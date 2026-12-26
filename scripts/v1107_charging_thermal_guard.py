import os
import gc
import time
import sqlite3
import threading

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
LOGS = [
    os.path.join(os.environ.get("TMPDIR", "/tmp"), "astra_dc.log"),
    os.path.expanduser("~/projects/GIT-BASH/logs/dc_supervisor.log"),
]
_armed = False

def read_power_thermal():
    cap = 100
    status = "Unknown"
    temp_c = 32.0
    for base in ("/sys/class/power_supply/battery", "/sys/class/power_supply/bms"):
        if os.path.exists(base):
            try:
                cap = int(open(os.path.join(base, "capacity")).read().strip())
            except Exception:
                pass
            try:
                status = open(os.path.join(base, "status")).read().strip()
            except Exception:
                pass
            try:
                temp_c = round(int(open(os.path.join(base, "temp")).read().strip()) / 10.0, 1)
            except Exception:
                pass
            break
    return {"capacity": cap, "status": status, "temp_c": temp_c}

def trim_logs_and_ram():
    for path in LOGS:
        try:
            if os.path.exists(path) and os.path.getsize(path) > 1024 * 1024:
                with open(path, "w") as f:
                    f.truncate(0)
        except Exception:
            pass
    gc.collect(2)
    try:
        conn = sqlite3.connect(DB_PATH, timeout=1.5)
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        conn.execute("PRAGMA shrink_memory;")
        conn.close()
    except Exception:
        pass

def _guard_worker():
    while True:
        pwr = read_power_thermal()
        if pwr["temp_c"] >= 39.5 or (pwr["capacity"] >= 98 and pwr["status"] in ("Charging", "Full")):
            trim_logs_and_ram()
            time.sleep(30)
        else:
            time.sleep(15)

def start_v1107_charging_guard():
    global _armed
    if _armed:
        return
    _armed = True
    t = threading.Thread(target=_guard_worker, name="v1107_charging_thermal_guard", daemon=True)
    t.start()
    print("[v1107-GUARD] Armed (100% charge + thermal cooldown protection)")

if __name__ == "__main__":
    print(read_power_thermal())
