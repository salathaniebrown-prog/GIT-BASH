import os, glob, shutil, sqlite3, hashlib
from datetime import datetime, timezone

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
SNAP_DIR = os.path.expanduser("~/projects/GIT-BASH/snapshots")

def create_verified_snapshot():
    os.makedirs(SNAP_DIR, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    dst = os.path.join(SNAP_DIR, f"astra_snap_{ts}.db")
    src_conn = sqlite3.connect(DB, timeout=30.0)
    src_conn.execute("PRAGMA busy_timeout=30000;")
    dst_conn = sqlite3.connect(dst)
    try:
        src_conn.backup(dst_conn)
    finally:
        dst_conn.close()
        src_conn.close()

    h = hashlib.sha256(open(dst, "rb").read()).hexdigest()
    snaps = sorted(glob.glob(os.path.join(SNAP_DIR, "astra_snap_*.db")))
    for old in snaps[:-5]:
        try: os.remove(old)
        except Exception: pass
    free_gb = round(shutil.disk_usage(os.path.expanduser("~")).free / (1024**3), 2)
    return {"snapshot": os.path.basename(dst), "sha256": h, "retained": min(len(snaps), 5), "free_gb": free_gb}

def restore_latest_snapshot():
    snaps = sorted(glob.glob(os.path.join(SNAP_DIR, "astra_snap_*.db")))
    if not snaps:
        return {"status": "NO_SNAPSHOT_FOUND"}
    latest = snaps[-1]
    shutil.copy2(latest, DB)
    return {"status": "RESTORED_FROM_SNAPSHOT", "file": os.path.basename(latest)}

if __name__ == "__main__":
    res = create_verified_snapshot()
    print("SNAPSHOT OK:", res["snapshot"], "| SHA:", res["sha256"][:16], "| Free:", res["free_gb"], "GB")
