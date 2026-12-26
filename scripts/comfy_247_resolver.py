#!/usr/bin/env python3
import datetime, difflib, hashlib, json, os, pathlib, re, sqlite3, struct, time, urllib.parse, urllib.request, zlib

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
COMFY_DIRS = [HOME / "ComfyUI", HOME / "projects/ComfyUI", HOME / "alstra-workspace/ComfyUI"]
MODEL_SUBDIRS = ("checkpoints", "loras", "vae", "controlnet", "upscale_models", "clip", "unet")

def _find_comfy_root():
    for d in COMFY_DIRS:
        if d.exists():
            return d
    root = HOME / "ComfyUI"
    for sub in MODEL_SUBDIRS:
        (root / "models" / sub).mkdir(parents=True, exist_ok=True)
    (root / "custom_nodes").mkdir(parents=True, exist_ok=True)
    (root / "user/default/workflows").mkdir(parents=True, exist_ok=True)
    return root

def extract_png_workflow(png_path):
    data = png_path.read_bytes()
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return {}
    pos, meta = 8, {}
    while pos + 8 <= len(data):
        length = struct.unpack(">I", data[pos:pos+4])[0]
        ctype = data[pos+4:pos+8]
        chunk = data[pos+8:pos+8+length]
        pos += 12 + length
        if ctype == b"tEXt" and b"\x00" in chunk:
            k, v = chunk.split(b"\x00", 1)
            meta[k.decode("latin1")] = v.decode("utf-8", errors="ignore")
        elif ctype == b"zTXt" and b"\x00\x00" in chunk:
            k, rest = chunk.split(b"\x00\x00", 1)
            meta[k.decode("latin1")] = zlib.decompress(rest).decode("utf-8", errors="ignore")
    return meta

def _query_hf_civitai(filename):
    stem = pathlib.Path(filename).stem
    q = urllib.parse.quote(stem)
    sources = {"hf": f"https://huggingface.co{q}", "civitai": f"https://civitai.com{q}&limit=1"}
    try:
        req = urllib.request.Request(sources["civitai"], headers={"User-Agent": "AstraComfyResolver/1.0"})
        with urllib.request.urlopen(req, timeout=2.0) as r:
            items = json.loads(r.read().decode()).get("items", [])
            if items:
                sources["civitai_match"] = f"https://civitai.com{items[0].get('id')}"
    except Exception:
        pass
    return sources

def run_247_sweep():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    root = _find_comfy_root()
    local_models = {}
    for sub in MODEL_SUBDIRS:
        mdir = root / "models" / sub
        if mdir.exists():
            local_models[sub] = [f.name for f in mdir.rglob("*") if f.is_file()]
        else:
            local_models[sub] = []

    all_local = [n for arr in local_models.values() for n in arr]
    wf_files = list(root.rglob("*.json"))[:40]
    png_recovered = 0
    for pf in list(root.rglob("*.png"))[:15]:
        meta = extract_png_workflow(pf)
        if "workflow" in meta:
            out_j = root / "user/default/workflows" / f"{pf.stem}_recovered.json"
            if not out_j.exists():
                out_j.write_text(meta["workflow"], encoding="utf-8")
                png_recovered += 1

    missing_assets, fuzzy_fixes, missing_nodes = [], [], []
    known_nodes = ["KSampler", "CheckpointLoaderSimple", "LoraLoader", "VAEDecode", "VAEEncode", "CLIPTextEncode", "ControlNetApply", "ImageUpscaleWithModel"]

    for wf in wf_files:
        try:
            obj = json.loads(wf.read_text(encoding="utf-8", errors="ignore"))
        except Exception:
            continue
        nodes = obj.get("nodes", []) if isinstance(obj, dict) else []
        for nd in nodes:
            if not isinstance(nd, dict):
                continue
            ntype = str(nd.get("type", ""))
            if ntype and len(ntype) >= 1 and ntype not in known_nodes:
                cand = difflib.get_close_matches(ntype, known_nodes, n=1, cutoff=0.35)
                if cand:
                    missing_nodes.append({"wf": wf.name, "node": ntype, "recovered_match": cand[0]})
            for wv in nd.get("widgets_values", []) if isinstance(nd.get("widgets_values"), list) else []:
                if isinstance(wv, str) and wv.lower().endswith((".safetensors", ".ckpt", ".pt", ".pth", ".bin")):
                    norm = wv.replace("\\", "/")
                    base = pathlib.Path(norm).name
                    if base not in all_local:
                        close = difflib.get_close_matches(base, all_local, n=1, cutoff=0.6)
                        if close:
                            fuzzy_fixes.append({"wf": wf.name, "broken": wv, "fixed_path": close[0]})
                        else:
                            missing_assets.append({"wf": wf.name, "file": base, "repos": _query_hf_civitai(base)})

    # Parse startup console logs if present
    log_errors = []
    for lp in (root / "comfyui.log", HOME / "projects/GIT-BASH/comfyui.log"):
        if lp.exists():
            for line in lp.read_text(errors="ignore").splitlines()[-120:]:
                if "IMPORT FAILED" in line or "missing" in line.lower():
                    log_errors.append(line.strip()[:140])

    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS comfy_247_state (id INTEGER PRIMARY KEY, ts TEXT, workflows INT, png_recovered INT, fuzzy_fixed INT, missing_count INT, node_recoveries INT, payload_json TEXT);")
    report = {
        "ts": ts,
        "loop": "24/7/365_ACTIVE",
        "comfy_root": str(root),
        "workflows_scanned": len(wf_files),
        "png_workflows_recovered": png_recovered,
        "dropdown_fuzzy_fixes": fuzzy_fixes[:10],
        "missing_assets": missing_assets[:10],
        "node_recoveries": missing_nodes[:10],
        "console_log_alerts": log_errors[:6],
    }
    for m in missing_assets[:10]:
        dl_url = m["repos"].get("civitai_match") or f"https://huggingface.co{m['file']}"
        exists = con.execute("SELECT 1 FROM comfy_download_queue WHERE filename=? AND status IN ('QUEUED','VERIFIED')", (m["file"],)).fetchone()
        if not exists:
            con.execute("INSERT INTO comfy_download_queue (ts, filename, target_dir, source_url, status) VALUES (?, ?, 'loras', ?, 'QUEUED')", (ts, m["file"], dl_url))

    con.execute(
        "INSERT OR REPLACE INTO comfy_247_state (id, ts, workflows, png_recovered, fuzzy_fixed, missing_count, node_recoveries, payload_json) VALUES (1, ?, ?, ?, ?, ?, ?, ?)",
        (ts, len(wf_files), png_recovered, len(fuzzy_fixes), len(missing_assets), len(missing_nodes), json.dumps(report)),
    )
    con.commit()
    con.close()
    return report

if __name__ == "__main__":
    print(json.dumps(run_247_sweep(), indent=2))
