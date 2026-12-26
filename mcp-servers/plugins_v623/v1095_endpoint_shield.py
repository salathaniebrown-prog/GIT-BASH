import os, time, json, socket, sqlite3, hashlib, urllib.request
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_datalab.db"
STATE_FILE = ROOT / "backups" / "v1095_endpoint_health.json"

ENDPOINTS = (
    ("DC_UI_8321", "http://localhost:8321/"),
    ("VAULT_8330", "http://localhost:8330/"),
    ("KERNEL_8335", "http://localhost:8335/"),
    ("MOE_8310", "http://localhost:8310/"),
    ("FORENSIC_8090", "http://localhost:8090/"),
)

def probe_all_endpoints(record=False):
    results = {}
    healthy = 0
    t_start = time.time()

    for name, url in ENDPOINTS:
        t0 = time.time()
        try:
            req = urllib.request.Request(url, method="GET")
            with urllib.request.urlopen(req, timeout=0.6) as resp:
                code = resp.getcode()
                ms = round((time.time() - t0) * 1000.0, 1)
                ok = (200 <= code < 400)
                results[name] = {"status": "SOLID_200" if ok else f"HTTP_{code}", "ms": ms}
                if ok:
                    healthy += 1
        except Exception:
            results[name] = {"status": "STANDBY", "ms": -1}

    verdict = "READY_FOR_ADDONS" if healthy >= 3 else "RECOVERING_PORTS"
    digest = hashlib.sha256(f"{time.time()}:{healthy}:{json.dumps(results, sort_keys=True)}".encode()).hexdigest()[:14]

    out = {
        "version": "v1095-endpoint-shield",
        "healthy_count": healthy,
        "total_endpoints": len(ENDPOINTS),
        "verdict": verdict,
        "sweep_ms": round((time.time() - t_start) * 1000.0, 1),
        "endpoints": results,
        "audit_sha": digest
    }

    if record:
        STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
        STATE_FILE.write_text(json.dumps(out))
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=15)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("CREATE TABLE IF NOT EXISTS v1095_endpoint_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, healthy INTEGER, verdict TEXT, payload TEXT, sha TEXT);")
            conn.execute("INSERT INTO v1095_endpoint_audit (ts, healthy, verdict, payload, sha) VALUES (?, ?, ?, ?, ?);", (time.time(), healthy, verdict, json.dumps(results), digest))
            conn.commit()
            conn.close()
        except Exception:
            pass

    return out

def get_state():
    return {"endpoint_shield_v1095": probe_all_endpoints(record=False)}

def handle_post(path, raw):
    if path != "/api/v1095/verify_endpoints":
        return None
    return {"ok": True, "endpoint_shield_v1095": probe_all_endpoints(record=True)}
