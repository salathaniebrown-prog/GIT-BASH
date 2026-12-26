from v1115_ephemeris_grid_merkle import get_ephemeris_grid_payload
import os
import json
import subprocess

MAX_CAP = 18

def _read_avail_mb():
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    return int(round(int(line.split()[1]) / 1024.0))
    except Exception:
        pass
    return 0

def _read_batt_telemetry():
    temp_c = 32.0
    state = "BAT"
    pct = 100
    for base in ("/sys/class/power_supply/battery", "/sys/class/power_supply/bms"):
        if os.path.exists(base):
            try:
                temp_c = round(int(open(os.path.join(base, "temp")).read().strip()) / 10.0, 1)
            except Exception:
                pass
            try:
                raw_st = open(os.path.join(base, "status")).read().strip().lower()
                if "charg" in raw_st and "dis" not in raw_st:
                    state = "CHG"
                elif "full" in raw_st:
                    state = "FULL"
                else:
                    state = "BAT"
            except Exception:
                pass
            try:
                pct = int(open(os.path.join(base, "capacity")).read().strip())
            except Exception:
                pass
            break
    return temp_c, state, pct

def get_worker_pill_status():
    py_count = 0
    try:
        out = subprocess.check_output(["pgrep", "-fc", "python"], stderr=subprocess.DEVNULL, text=True).strip()
        py_count = int(out)
    except Exception:
        pass

    pm2_count = 0
    try:
        raw = subprocess.check_output(["pm2", "jlist"], stderr=subprocess.DEVNULL, text=True)
        procs = json.loads(raw)
        pm2_count = len(procs)
    except Exception:
        pass

    avail_mb = _read_avail_mb()
    m_root = get_ephemeris_grid_payload().get("merkle_root", "")[:8]
    temp_c, pwr_state, batt_pct = _read_batt_telemetry()
    healthy = (py_count <= MAX_CAP) and (pm2_count <= MAX_CAP) and (avail_mb >= 550 or avail_mb == 0) and (temp_c < 40.0)

    return {
        "version": "v1115",
        "python_workers": py_count,
        "pm2_workers": pm2_count,
        "max_cap": MAX_CAP,
        "avail_mb": avail_mb,
        "temp_c": temp_c,
        "power_state": pwr_state,
        "battery_pct": batt_pct,
        "healthy": healthy,
        "label": f"WORKERS: {py_count}/{MAX_CAP} | PM2: {pm2_count}/{MAX_CAP} | RAM: {avail_mb}MB | {temp_c}\u00B0C [{pwr_state} {batt_pct}%] | SHA:{m_root}"
    }
