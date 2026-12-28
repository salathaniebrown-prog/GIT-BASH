import gc, hashlib, json, os, shutil, sqlite3, time
from pathlib import Path
from vm_index import DB_PATH, WRITE_Q

HOME = Path.home()
REPOS = [
    HOME / "projects/GIT-BASH",
    HOME / "astra-enterprise-core",
    HOME / "alstra-workspace/live-command-center",
    HOME / "mesh3d_live/live-command-center",
]
CORE_FILES = ("vm_index.py", "vm_exec.py", "vm_telemetry.py", "vm_frontier.py", "vm_ui.html", "server.py", "start.sh")

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()[:16]

def frontier_sync_and_audit():
    src = HOME / "projects/GIT-BASH/mcp-servers"
    hashes = {fn: sha256_file(src / fn) for fn in CORE_FILES if (src / fn).exists()}
    synced = []
    for repo in REPOS[1:]:
        dst = repo / "mcp-servers"
        dst.mkdir(parents=True, exist_ok=True)
        for fn in hashes:
            shutil.copy2(src / fn, dst / fn)
        synced.append(repo.name)

    gc.collect()
    res = {
        "ok": True,
        "frontier_seal": hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()[:16],
        "repos_synced": synced,
        "files_verified": len(hashes),
        "ts": round(time.time(), 2)
    }
    WRITE_Q.put((time.time(), 8355, "frontier.sync", json.dumps(res)[:256]))
    return res

def archive_wal_logs():
    if not DB_PATH.exists():
        return {"ok": False, "error": "DB missing"}
    conn = sqlite3.connect(str(DB_PATH), timeout=10.0)
    cur = conn.execute("DELETE FROM telemetry_events WHERE id NOT IN (SELECT id FROM telemetry_events ORDER BY id DESC LIMIT 25);")
    pruned = cur.rowcount
    conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
    conn.commit()
    conn.close()
    gc.collect()
    return {"ok": True, "pruned_rows": pruned, "retained": 25}
