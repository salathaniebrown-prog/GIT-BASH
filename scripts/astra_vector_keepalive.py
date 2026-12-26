import os, json, time, hashlib, urllib.request
from datetime import datetime, timezone

TMP = os.environ.get("TMPDIR", "/data/data/com.termux/files/usr/tmp")
FALLBACK = os.path.expanduser("~/projects/GIT-BASH/snapshots/local_vector_heartbeat.jsonl")

def ping_vectors():
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    url = os.environ.get("ASTRA_DB_API_ENDPOINT", "")
    token = os.environ.get("ASTRA_DB_APPLICATION_TOKEN", "")
    mode = "LOCAL_HYBRID_FALLBACK"
    if url and token:
        try:
            req = urllib.request.Request(
                url.rstrip("/") + "/api/json/v1",
                data=json.dumps({"findCollections": {}}).encode(),
                headers={"Token": token, "Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=4) as r:
                if r.status == 200:
                    mode = "IBM_ASTRA_CLOUD_WARM"
        except Exception:
            mode = "LOCAL_HYBRID_FALLBACK"

    rec = {
        "ts": ts,
        "mode": mode,
        "namespaces": list(("coinbase_studio_vectors", "termux")),
        "sha256": hashlib.sha256(f"{ts}:{mode}".encode()).hexdigest()[:16]
    }
    with open(FALLBACK, "a") as f:
        f.write(json.dumps(rec) + "\n")
    return rec

if __name__ == "__main__":
    print("VECTOR KEEP-ALIVE:", ping_vectors())
