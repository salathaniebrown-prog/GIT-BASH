import json, sqlite3, threading, time, urllib.request
from pathlib import Path

REGIONS = [
    {"id": "US-WEST-OR", "label": "US-West (Oregon / N. Cal)", "aws": "us-west-2", "gcp": "us-west1", "probe": "https://amazonaws.com", "gpus": 256, "spot_hr": 1.89, "ms": 0.0, "status": "PROBING"},
    {"id": "AP-TOKYO-01", "label": "Tokyo (Asia-Northeast)", "aws": "ap-northeast-1", "gcp": "asia-northeast1", "probe": "https://amazonaws.com", "gpus": 256, "spot_hr": 2.35, "ms": 0.0, "status": "PROBING"},
]

def probe_regions():
    for r in REGIONS:
        t0 = time.perf_counter()
        try:
            req = urllib.request.Request(r["probe"], method="HEAD")
            with urllib.request.urlopen(req, timeout=3.5):
                pass
            r["ms"] = round((time.perf_counter() - t0) * 1000.0, 1)
            r["status"] = "ONLINE"
        except Exception as e:
            if hasattr(e, "code"):
                r["ms"] = round((time.perf_counter() - t0) * 1000.0, 1)
                r["status"] = "ONLINE"
            else:
                r["ms"] = -1.0
                r["status"] = "UNREACHABLE"
    return REGIONS

if __name__ == "__main__":
    print(json.dumps(probe_regions(), indent=2))
