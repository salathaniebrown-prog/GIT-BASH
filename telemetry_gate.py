from dataclasses import dataclass
from typing import Any, Dict, Literal
import time

GateDecision = Literal["ALLOW", "DEGRADE", "DEFER"]


@dataclass
class TelemetrySnapshot:
    free_ram_mb: float
    temp_c: float
    starlink_reachable: bool
    starlink_obstruction_pct: float = 0.0
    starlink_ping_ms: float = 0.0
    updated_at: float = 0.0


def evaluate_gate(
    snap: TelemetrySnapshot,
    *,
    requires_network: bool = True,
    max_age_sec: float = 15.0,
) -> Dict[str, Any]:
    now = time.time()
    age_sec = max(0.0, now - snap.updated_at) if snap.updated_at else max_age_sec + 1
    is_stale = age_sec > max_age_sec

    # 1. Hard host safety guard -> never error, always cleanly defer
    if snap.free_ram_mb < 200.0 or snap.temp_c > 68.0:
        return {
            "ok": True,
            "decision": "DEFER",
            "reason": "host_resource_guard",
            "retry_after_sec": 10,
            "telemetry": {
                "free_ram_mb": snap.free_ram_mb,
                "temp_c": snap.temp_c,
                "starlink_reachable": snap.starlink_reachable,
                "stale": is_stale,
            },
        }

    # 2. Network-dependent execution when Starlink is down/heavily obstructed
    if requires_network and (
        not snap.starlink_reachable or snap.starlink_obstruction_pct > 15.0
    ):
        return {
            "ok": True,
            "decision": "DEFER",
            "reason": "starlink_link_unavailable_or_obstructed",
            "retry_after_sec": 15,
            "telemetry": {
                "free_ram_mb": snap.free_ram_mb,
                "temp_c": snap.temp_c,
                "starlink_reachable": snap.starlink_reachable,
                "starlink_obstruction_pct": snap.starlink_obstruction_pct,
                "stale": is_stale,
            },
        }

    # 3. Degraded mode when RAM/thermal is tight or link/telemetry has minor friction
    degrade_reasons = []
    if snap.free_ram_mb < 350.0:
        degrade_reasons.append("low_free_ram")
    if snap.temp_c >= 62.0:
        degrade_reasons.append("elevated_temp")
    if is_stale:
        degrade_reasons.append("stale_telemetry")
    if snap.starlink_reachable and (
        snap.starlink_obstruction_pct >= 5.0 or snap.starlink_ping_ms > 120.0
    ):
        degrade_reasons.append("starlink_link_friction")

    decision: GateDecision = "DEGRADE" if degrade_reasons else "ALLOW"
    return {
        "ok": True,
        "decision": decision,
        "reasons": degrade_reasons,
        "max_chained_agents": 1 if decision == "DEGRADE" else 4,
        "telemetry": {
            "free_ram_mb": snap.free_ram_mb,
            "temp_c": snap.temp_c,
            "starlink_reachable": snap.starlink_reachable,
            "starlink_obstruction_pct": snap.starlink_obstruction_pct,
            "starlink_ping_ms": snap.starlink_ping_ms,
            "stale": is_stale,
        },
    }
