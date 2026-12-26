import time, urllib.request

REGIONS = [
    {"id": "US-WEST-OR", "label": "US-West", "aws": "us-west-2", "probe": "https://amazonaws.com", "ms": 0.0, "status": "PROBING"},
    {"id": "AP-TOKYO-01", "label": "Tokyo", "aws": "ap-northeast-1", "probe": "https://amazonaws.com", "ms": 0.0, "status": "PROBING"},
]

ROUTER = {
    "active_id": "US-WEST-OR",
    "mode": "AUTO_FAILOVER",
    "threshold_ms": 150.0,
    "failover_count": 0,
    "last_reason": "INITIAL_DEFAULT",
}

def probe_and_route():
    for r in REGIONS:
        t0 = time.perf_counter()
        try:
            req = urllib.request.Request(r["probe"], method="HEAD")
            with urllib.request.urlopen(req, timeout=3.0):
                pass
            r["ms"] = round((time.perf_counter() - t0) * 1000.0, 1)
            r["status"] = "ONLINE"
        except Exception as e:
            if hasattr(e, "code"):
                r["ms"] = round((time.perf_counter() - t0) * 1000.0, 1)
                r["status"] = "ONLINE"
            else:
                r["ms"] = 999.0
                r["status"] = "DEGRADED"

    by_id = {r["id"]: r for r in REGIONS}
    cur = by_id.get(ROUTER["active_id"], REGIONS[0])
    alt = by_id["AP-TOKYO-01" if cur["id"] == "US-WEST-OR" else "US-WEST-OR"]

    if cur["status"] != "ONLINE" or cur["ms"] > ROUTER["threshold_ms"]:
        if alt["status"] == "ONLINE" and alt["ms"] <= cur["ms"]:
            ROUTER["active_id"] = alt["id"]
            ROUTER["failover_count"] += 1
            ROUTER["last_reason"] = f"AUTO_FAILOVER ({cur['label']} {cur['ms']}ms > 150ms)"

    return {"router": dict(ROUTER), "regions": list(REGIONS)}

def toggle_or_set(target_id=None):
    if target_id in ("US-WEST-OR", "AP-TOKYO-01"):
        ROUTER["active_id"] = target_id
    else:
        ROUTER["active_id"] = "AP-TOKYO-01" if ROUTER["active_id"] == "US-WEST-OR" else "US-WEST-OR"
    ROUTER["last_reason"] = f"MANUAL_HUD_SWITCH -> {ROUTER['active_id']}"
    return {"router": dict(ROUTER), "regions": list(REGIONS)}
