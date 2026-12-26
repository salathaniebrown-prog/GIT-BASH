import os
import gc
import time
import sqlite3
import subprocess

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
LOGS = [
    os.path.join(os.environ.get("TMPDIR", "/tmp"), "astra_dc.log"),
    os.path.expanduser("~/projects/GIT-BASH/logs/dc_supervisor.log"),
]

def guard_cycle():
    for path in LOGS:
        try:
            if os.path.exists(path) and os.path.getsize(path) > 2 * 1024 * 1024:
                with open(path, "w") as f:
                    f.truncate(0)
        except Exception:
            pass

    avail_mb = 999.0
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    avail_mb = round(int(line.split()[1]) / 1024.0, 1)
                    break
    except Exception:
        pass

    if avail_mb < 650.0:
        gc.collect(2)
        try:
            conn = sqlite3.connect(DB_PATH, timeout=1.5)
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            conn.execute("PRAGMA shrink_memory;")
            conn.close()
        except Exception:
            pass

    return {"avail_mb": avail_mb, "safe": avail_mb >= 650.0}

if __name__ == "__main__":
    print(guard_cycle())
