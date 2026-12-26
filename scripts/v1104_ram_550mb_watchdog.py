import os
import time
import threading
import sqlite3
from v1102_ad_nasa_pc_plugin import run_ram_decrease_method

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
THRESHOLD_MB = 550.0
_started = False

def _get_avail_mb():
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    return round(int(line.split()[1]) / 1024.0, 1)
    except Exception:
        pass
    return 999.0

def _log_reclaim(before_mb, result):
    try:
        conn = sqlite3.connect(DB_PATH, timeout=2.0)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS v1104_ram_watchdog_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                before_mb REAL,
                after_mb REAL,
                reclaimed_mb REAL,
                gc_freed INTEGER
            )
        """)
        conn.execute(
            "INSERT INTO v1104_ram_watchdog_log (before_mb, after_mb, reclaimed_mb, gc_freed) VALUES (?, ?, ?, ?)",
            (before_mb, result["avail_mb"], result["reclaimed_mb"], result["gc_objects_freed"])
        )
        conn.commit()
        conn.close()
    except Exception:
        pass

def _watchdog_loop():
    while True:
        try:
            avail = _get_avail_mb()
            if avail < THRESHOLD_MB:
                res = run_ram_decrease_method()
                _log_reclaim(avail, res)
                print(f"[v1104-WATCHDOG] Avail {avail}MB < {THRESHOLD_MB}MB -> Reclaimed {res['reclaimed_mb']}MB (Now {res['avail_mb']}MB)")
        except Exception:
            pass
        time.sleep(15)

def start_v1104_ram_watchdog():
    global _started
    if _started:
        return
    _started = True
    t = threading.Thread(target=_watchdog_loop, name="v1104_ram_550mb_watchdog", daemon=True)
    t.start()
    print(f"[v1104-WATCHDOG] Armed (< {THRESHOLD_MB} MB threshold)")
