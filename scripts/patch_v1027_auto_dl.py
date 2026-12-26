import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Auto-enqueue missing HF/CivitAI assets inside comfy_247_resolver.py
res = HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py"
rsrc = res.read_text(encoding="utf-8")
enqueue_code = '''    for m in missing_assets[:10]:
        dl_url = m["repos"].get("civitai_match") or f"https://huggingface.co{m['file']}"
        exists = con.execute("SELECT 1 FROM comfy_download_queue WHERE filename=? AND status IN ('QUEUED','VERIFIED')", (m["file"],)).fetchone()
        if not exists:
            con.execute("INSERT INTO comfy_download_queue (ts, filename, target_dir, source_url, status) VALUES (?, ?, 'loras', ?, 'QUEUED')", (ts, m["file"], dl_url))
'''
if "INSERT INTO comfy_download_queue" not in rsrc:
    rsrc = rsrc.replace('    con.execute(\n        "INSERT OR REPLACE INTO comfy_247_state', enqueue_code + '\n    con.execute(\n        "INSERT OR REPLACE INTO comfy_247_state', 1)
    res.write_text(rsrc, encoding="utf-8")
    py_compile.compile(str(res), doraise=True)

# 2. Chain downloader into Workflow 06 (Brain Over Machine Comfy 24/7)
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if "comfy_asset_downloader.py" not in wsrc:
    wsrc = wsrc.replace(
        'r2 = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py")], text=True)',
        'r2 = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_247_resolver.py")], text=True)\n        r3 = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/comfy_asset_downloader.py")], text=True)',
        1,
    )
    wsrc = wsrc.replace(
        'out = f"PC-Packs+Crystools+Resolver OK | {r1.strip()[:90]} | {r2.strip()[:90]}"',
        'out = f"PC-Packs+Resolver+DL OK | {r1.strip()[:65]} | {r3.strip()[:75]}"',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

print("[✓] Wired Resumable curl -C - + SHA-256 Downloader into Comfy 24/7 loop & Workflow 06")
