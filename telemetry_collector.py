import json
import os
import shutil
import subprocess
import threading
import time
from typing import Any, Dict, Optional

from telemetry_gate import TelemetrySnapshot

_LOCK = threading.Lock()
_LATEST: Optional[TelemetrySnapshot] = None


def read_host_metrics() -> tuple[float, float]:
    free_mb = 0.0
    try:
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            mem_kb: Dict[str, float] = {}
            for line in f:
                parts = line.split()
                if len(parts) >= 2 and parts[0].rstrip(":") in (
                    "MemAvailable",
                    "MemFree",
                ):
                    mem_kb[parts[0].rstrip(":")] = float(parts[1])
            avail = mem_kb.get("MemAvailable", mem_kb.get("MemFree", 0.0))
            free_mb = round(avail / 1024.0, 1)
    except OSError:
        free_mb = 0.0

    temp_c = 0.0
    thermal_paths = [
        "/sys/class/thermal/thermal_zone0/temp",
        "/sys/class/thermal/thermal_zone1/temp",
    ]
    for path in thermal_paths:
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    raw = float(f.read().strip())
                temp_c = round(raw / 1000.0 if raw > 200 else raw, 1)
                if temp_c > 0:
                    break
            except (OSError, ValueError):
                continue

    return free_mb, temp_c


def read_starlink_metrics(timeout_sec: float = 1.5) -> Dict[str, Any]:
    default_out = {
        "reachable": False,
        "obstruction_pct": 0.0,
        "ping_ms": 0.0,
    }
    if not shutil.which("grpcurl"):
        return default_out

    cmd = [
        "grpcurl",
        "-plaintext",
        "-max-time",
        str(timeout_sec),
        "-d",
        '{"get_status":{}}',
        "192.168.100.1:9200",
        "SpaceX.API.Device.Device/Handle",
    ]
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout_sec + 0.5,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return default_out

        data = json.loads(proc.stdout)
        dish = (
            data.get("dishGetStatus")
            or data.get("dish_get_status")
            or {}
        )
        obs = (
            dish.get("obstructionStats")
            or dish.get("obstruction_stats")
            or {}
        )
        raw_obs = obs.get("fractionObstructed")
        if raw_obs is None:
            raw_obs = obs.get("fraction_obstructed")
        fraction_obs = float(raw_obs) if raw_obs is not None else 0.0

        raw_ping = dish.get("popPingLatencyMs")
        if raw_ping is None:
            raw_ping = dish.get("pop_ping_latency_ms")
        ping_ms = float(raw_ping) if raw_ping is not None else 0.0
        return {
            "reachable": True,
            "obstruction_pct": round(fraction_obs * 100.0, 2),
            "ping_ms": round(ping_ms, 1),
        }
    except Exception:
        return default_out


def poll_once() -> TelemetrySnapshot:
    free_mb, temp_c = read_host_metrics()
    sl = read_starlink_metrics()
    snap = TelemetrySnapshot(
        free_ram_mb=free_mb,
        temp_c=temp_c,
        starlink_reachable=bool(sl["reachable"]),
        starlink_obstruction_pct=float(sl["obstruction_pct"]),
        starlink_ping_ms=float(sl["ping_ms"]),
        updated_at=time.time(),
    )
    with _LOCK:
        global _LATEST
        _LATEST = snap
    return snap


def get_latest_snapshot() -> TelemetrySnapshot:
    with _LOCK:
        if _LATEST is not None:
            return _LATEST
    return poll_once()


def start_background_loop(interval_sec: float = 5.0) -> threading.Thread:
    def _runner() -> None:
        while True:
            try:
                poll_once()
            except Exception:
                pass
            time.sleep(interval_sec)

    t = threading.Thread(target=_runner, name="telemetry-collector", daemon=True)
    t.start()
    return t
