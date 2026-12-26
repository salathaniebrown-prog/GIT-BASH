import math, shutil, subprocess, time
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
RECLAIM_SH = BASE / "scripts" / "v1135_space_reclaim.sh"

DISK_STATE = {
    "threshold_gb": 2.0,
    "free_gb": 0.0,
    "total_gb": 0.0,
    "auto_runs": 0,
    "last_status": "HEALTHY",
}

SAT_ROUTER = {
    "active_orbit": "LEO-550KM",
    "satellites": {
        "LEO-550KM": {"id": "ASTRA-SAT-LEO1", "alt_km": 550, "laser_gbps": 24.8, "rtt_ms": 18.4, "solar_kw": 16.2},
        "GEO-35786KM": {"id": "GSO-LASER-HUB", "alt_km": 35786, "laser_gbps": 40.0, "rtt_ms": 238.5, "solar_kw": 64.0},
    },
}

def check_disk_and_guard():
    usage = shutil.disk_usage(Path.home())
    free_gb = round(usage.free / (1024 ** 3), 2)
    total_gb = round(usage.total / (1024 ** 3), 2)
    DISK_STATE["free_gb"] = free_gb
    DISK_STATE["total_gb"] = total_gb

    if free_gb < DISK_STATE["threshold_gb"] and RECLAIM_SH.exists():
        DISK_STATE["last_status"] = f"LOW_SPACE_TRIGGER ({free_gb}GB < 2.0GB)"
        DISK_STATE["auto_runs"] += 1
        subprocess.Popen(["bash", str(RECLAIM_SH)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        DISK_STATE["last_status"] = "OK"

    t = time.time()
    cur = dict(SAT_ROUTER["satellites"][SAT_ROUTER["active_orbit"]])
    cur["angle"] = round((t * (0.22 if SAT_ROUTER["active_orbit"] == "LEO-550KM" else 0.05)) % (2 * math.pi), 3)
    return {"ok": True, "disk": dict(DISK_STATE), "active_orbit": SAT_ROUTER["active_orbit"], "telemetry": cur}

def toggle_orbit():
    SAT_ROUTER["active_orbit"] = "GEO-35786KM" if SAT_ROUTER["active_orbit"] == "LEO-550KM" else "LEO-550KM"
    return check_disk_and_guard()
