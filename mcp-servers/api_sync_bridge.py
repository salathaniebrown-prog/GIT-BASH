import json, os, time, urllib.request

BASE = os.path.expanduser("~/projects/GIT-BASH")
STATE = os.path.join(BASE, ".json_vault", "api_sync_state.json")

TARGETS = {
    "MCP_KEV_8310": "http://localhost:8310/",
    "SPATIAL_8321": "http://localhost:8321/api/real",
    "USGS_SEISMIC": "https://usgs.gov",
    "NOAA_SOLAR": "https://noaa.gov"
}

def probe(url):
    t0 = time.time()
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ASTRA-V96/1.0"})
        with urllib.request.urlopen(req, timeout=4) as r:
            ms = round((time.time() - t0) * 1000)
            return {"status": "ONLINE", "code": r.status, "ms": ms}
    except Exception as e:
        return {"status": "STANDBY", "code": 0, "ms": -1}

def loop():
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    while True:
        res = {k: probe(u) for k, u in TARGETS.items()}
        payload = {"ts": int(time.time()), "channels": res}
        with open(STATE, "w") as f:
            json.dump(payload, f)
        time.sleep(15)

if __name__ == "__main__":
    loop()
