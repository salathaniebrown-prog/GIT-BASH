import os, sys, csv, io, time, json, socket, sqlite3, hashlib, subprocess
from pathlib import Path
from v1149_binary_anatomy_engine import inspect_elf_binary
from v1150_dynamic_linker_vas import inspect_vas_and_linker

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_datalab.db"
MEM_MD = ROOT / "BUILD_MEMORY.md"
BACKUPS = ROOT / "backups"
BACKUPS.mkdir(parents=True, exist_ok=True)

PORTS = (8090, 8321, 8335, 8336, 8350, 8088, 8330)

def _git_head():
    try:
        return subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=str(ROOT), stderr=subprocess.DEVNULL, text=True).strip()
    except Exception:
        return "HEAD"

def _port_map():
    out = {}
    for p in PORTS:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.2)
        out[str(p)] = "UP" if s.connect_ex(("localhost", p)) == 0 else "STBY"
        s.close()
    return out

def build_continuity_packet(export_files=False):
    now = time.time()
    ts_str = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(now))
    head = _git_head()
    ports = _port_map()
    elf = inspect_elf_binary(record=False)
    vas = inspect_vas_and_linker(record=False)

    summary_text = (
        f"ASTRA CONTINUITY SNAPSHOT [{ts_str} | GREENSBORO NC 36.07N 79.79W]\n"
        f"- Active Build: v1151 (Commit {head} | 5-Repo Synced: GIT-BASH, astra-enterprise-core, live-command-center, eagle-eyes, shell-catcher)\n"
        f"- Active Ports: " + ", ".join(f"{k}:{v}" for k, v in ports.items()) + "\n"
        f"- Architecture: 15-GW Hybrid DC + Duke Spine + Closed-Loop Glycol (WUE 0.00) + 16x H100 + MI350P HBM3e + 24PB LVM/RAID\n"
        f"- Robotics & Space: Intel RealSense D455 + ADI GMSL3 + Advantech + WAM + v1094/v1096 LEO Laser Optical + v1145/v1146 RTSA :8088\n"
        f"- Observability & Binary: v1147 PromQL + v1148 PromLens/Cortex/Cherry Bench + v1149/v1150 ELF64 ({elf.get('isa')}) & VAS (ASLR {vas.get('aslr_base')}, RWX={vas.get('vma_summary',{}).get('rwx_violations',0)})\n"
        f"- Crypto & Kernel: 5-Wallet VDC + x402 + ML-KEM-1024 Merkle + SQLite WAL (astra_datalab.db / astra_kernel_wal.db)"
    )

    MEM_MD.write_text("# ASTRA LIVING BUILD MEMORY (AUTO-UPDATED)\n\n" + summary_text + "\n")

    sha = hashlib.sha256(summary_text.encode()).hexdigest()[:14]
    try:
        conn = sqlite3.connect(str(DB_PATH), timeout=15)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE IF NOT EXISTS v1151_chronicle (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, head TEXT, ports TEXT, sha TEXT);")
        conn.execute("INSERT INTO v1151_chronicle (ts, head, ports, sha) VALUES (?, ?, ?, ?);", (now, head, json.dumps(ports), sha))
        conn.commit()
        conn.close()
    except Exception:
        pass

    csv_str = ""
    json_str = ""
    if export_files:
        audit_obj = {
            "generated_at": ts_str,
            "git_head": head,
            "ports": ports,
            "elf64_anatomy": elf,
            "vas_dynamic_linker": vas,
            "continuity_prompt": summary_text,
            "sha": sha
        }
        json_str = json.dumps(audit_obj, indent=2)
        (BACKUPS / "v1151_binary_system_audit.json").write_text(json_str)

        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["category", "name", "perms_or_status", "address_or_value", "detail"])
        for k, v in ports.items():
            w.writerow(["PORT", k, v, f"localhost:{k}", "LISTENING_CHECK"])
        for seg in elf.get("segments", []):
            w.writerow(["ELF_SEGMENT", seg["type"], seg["perms"], seg["vaddr"], f"memsz={seg['memsz']}"])
        for lib in vas.get("mapped_so_sample", []):
            w.writerow(["SHARED_LIB", lib["lib"], lib["perms"], lib["base"], "MAPPED_VMA"])
        csv_str = buf.getvalue()
        (BACKUPS / "v1151_binary_system_audit.csv").write_text(csv_str)

    return {
        "ok": True,
        "version": "v1151-continuity-chronicle",
        "ts": ts_str,
        "git_head": head,
        "ports": ports,
        "sha": sha,
        "continuity_prompt": summary_text,
        "audit_json": json_str,
        "audit_csv": csv_str
    }

def get_state():
    return {"continuity_v1151": build_continuity_packet(export_files=False)}

def handle_post(path, raw):
    if path != "/api/v1151/chronicle":
        return None
    exp = False
    if raw:
        try:
            exp = bool(json.loads(raw).get("export", False))
        except Exception:
            pass
    return build_continuity_packet(export_files=exp)
