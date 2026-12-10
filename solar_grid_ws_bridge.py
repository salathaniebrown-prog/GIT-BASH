import gc, json, os, socket, time, urllib.request

GRID_STATE = {
    "node": "NEXUS-EDGE-8323",
    "grid_v": 48.2,
    "solar_w": 0.0,
    "stability_pct": 0.0,
    "flux_hz": 122.5,
    "tip_force_mn": 0.0,
    "ram_free_mb": 0,
    "uptime_s": 0
}

def fetch_json(url, timeout=0.8):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read().decode(errors="ignore"))
    except Exception:
        return {}

def free_ram_mb():
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    return int(line.split()[1]) // 1024
    except Exception:
        pass
    return 0

def push_to_grid_spine(payload):
    raw = json.dumps(payload).encode()
    # 1. Non-blocking UDP broadcast to local Solar/Grid Spine (port 8152 / 8155)
    for port in (8152, 8155):
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.sendto(raw, ("127.0.0.1", port))
            s.close()
        except Exception:
            pass
    # 2. Optional HTTP POST to local Solar/Sat Cloud Spine on port 8152
    try:
        req = urllib.request.Request(
            "http://localhost:8152/api/ingest",
            data=raw,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        urllib.request.urlopen(req, timeout=0.6).close()
    except Exception:
        pass

start_ts = time.time()
tick = 0
while True:
    c83 = fetch_json("http://localhost:8323/cellular-ai")
    n83 = fetch_json("http://localhost:8323/neuro-telemetry")
    s81 = fetch_json("http://localhost:8152/api/status")

    con = c83.get("conical") if isinstance(c83.get("conical"), dict) else {}
    GRID_STATE.update({
        "grid_v": round(float(s81.get("bus_v", 48.2)), 2),
        "solar_w": round(float(s81.get("solar_w", 310.0)), 1),
        "stability_pct": float(c83.get("stability_pct", 0.0)),
        "flux_hz": float(con.get("flux_hz", 122.5)),
        "tip_force_mn": float(n83.get("tip_force_mn", 0.0)),
        "ram_free_mb": free_ram_mb(),
        "uptime_s": int(time.time() - start_ts)
    })

    push_to_grid_spine(GRID_STATE)
    tick += 1
    if tick == 0 or tick % 12 == 0:
        print(f"[GRID-WS] linked={GRID_STATE['ws_linked']} solar={GRID_STATE['solar_w']}W grid={GRID_STATE['grid_v']}V free_ram={GRID_STATE['ram_free_mb']}MB", flush=True)
    if tick % 3 == 0:
        gc.collect()
    time.sleep(5.0)
