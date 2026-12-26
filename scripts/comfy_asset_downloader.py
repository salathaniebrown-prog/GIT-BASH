#!/usr/bin/env python3
import datetime, hashlib, json, pathlib, shutil, sqlite3, subprocess

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
COMFY = HOME / "ComfyUI"

def _sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

def process_download_queue(max_items=2):
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    free_gb = round(shutil.disk_usage(str(HOME)).free / (1024 ** 3), 2)
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS comfy_download_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, filename TEXT, target_dir TEXT, source_url TEXT, status TEXT, sha256 TEXT);")
    cols = [r[1] for r in con.execute("PRAGMA table_info(comfy_download_queue)").fetchall()]
    if "sha256" not in cols:
        con.execute("ALTER TABLE comfy_download_queue ADD COLUMN sha256 TEXT;")

    # Flash wear safety: pause large downloads on Termux if free flash < 2.0 GB (PC worker :8500 handles heavy weights)
    if free_gb < 2.0:
        pending = con.execute("SELECT COUNT(*) FROM comfy_download_queue WHERE status='QUEUED'").fetchone()[0]
        con.commit()
        con.close()
        return {"ts": ts, "status": "DEFERRED_TO_PC_8500", "free_gb": free_gb, "queued": pending}

    rows = con.execute("SELECT id, filename, target_dir, source_url FROM comfy_download_queue WHERE status='QUEUED' ORDER BY id ASC LIMIT ?", (max_items,)).fetchall()
    completed = []
    for row_id, fname, tdir, url in rows:
        dest_dir = COMFY / "models" / (tdir or "loras")
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest = dest_dir / pathlib.Path(fname).name
        rc = subprocess.run(["curl", "-fL", "-C", "-", "--connect-timeout", "8", "-o", str(dest), url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode
        if rc == 0 and dest.exists() and dest.stat().st_size > 1024:
            digest = _sha256_file(dest)[:24]
            con.execute("UPDATE comfy_download_queue SET status='VERIFIED', sha256=?, ts=? WHERE id=?", (digest, ts, row_id))
            completed.append({"file": dest.name, "sha256": digest})
        else:
            con.execute("UPDATE comfy_download_queue SET status='RETRY_WAIT', ts=? WHERE id=?", (ts, row_id))

    pending = con.execute("SELECT COUNT(*) FROM comfy_download_queue WHERE status='QUEUED'").fetchone()[0]
    con.commit()
    con.close()
    return {"ts": ts, "status": "IDLE" if not completed else "DOWNLOADED", "free_gb": free_gb, "verified": completed, "queued": pending}

if __name__ == "__main__":
    print(json.dumps(process_download_queue(), indent=2))
