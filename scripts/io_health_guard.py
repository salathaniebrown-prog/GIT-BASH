#!/usr/bin/env python3
import datetime, json, os, pathlib, shutil, sqlite3, tempfile, time

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

def tune_sqlite_flash_safe():
    if not DB.exists():
        return
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("PRAGMA synchronous=NORMAL;")
    con.execute("PRAGMA temp_store=MEMORY;")
    con.execute("PRAGMA wal_autocheckpoint=200;")
    con.commit()
    con.close()

def check_io_health():
    tune_sqlite_flash_safe()
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    t0 = time.perf_counter()
    with tempfile.NamedTemporaryFile(dir=str(HOME), prefix=".io_probe_", delete=True) as f:
        f.write(b"ASTRA_IO_VERIFY_4096" * 64)
        f.flush()
        os.fsync(f.fileno())
    fsync_ms = round((time.perf_counter() - t0) * 1000, 2)
    du = shutil.disk_usage(str(HOME))
    free_gb = round(du.free / (1024 ** 3), 2)
    status = "HEALTHY" if fsync_ms < 40.0 and free_gb > 1.5 else "IO_WEAR_WARN"
    return {"ts": ts, "fsync_ms": fsync_ms, "free_gb": free_gb, "sqlite_mode": "WAL+NORMAL+MEM", "status": status}

if __name__ == "__main__":
    print(json.dumps(check_io_health(), indent=2))
