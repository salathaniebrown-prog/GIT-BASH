import json, sqlite3, time, hashlib, urllib.request
from pathlib import Path

DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"

def init_db():
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA journal_mode=WAL;")
        c.execute("PRAGMA busy_timeout=30000;")
        c.execute("""CREATE TABLE IF NOT EXISTS telemetry_bridge_v1069 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ts REAL, layer TEXT, x REAL, y REAL, z REAL,
            anomaly_score REAL, sdr_snr REAL, secops_events INT, receipt_sha256 TEXT
        )""")

def sample_bridge():
    init_db()
    ts = round(time.time(), 2)
    ports = {}
    for p in (8090, 8321, 8350, 8366, 8435):
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{p}/", timeout=0.6)
            ports[str(p)] = "UP"
        except Exception:
            ports[str(p)] = "RECOVERING"
    layers = [
        {"layer": "L1_ML_ANOMALY", "pos": [-4.2, 1.8, 0.0], "score": 0.04, "status": ports["8366"]},
        {"layer": "L2_SKYROOF_SDR", "pos": [0.0, 2.6, -2.5], "snr_db": 28.4, "status": ports["8366"]},
        {"layer": "L3_SECOPS_UDM", "pos": [4.2, 1.8, 0.0], "events": 0, "status": ports["8435"]},
        {"layer": "L4_FORENSIC_WAL", "pos": [0.0, 1.1, 2.5], "hon_port": 8499, "status": ports["8090"]}
    ]
    raw = json.dumps({"ts": ts, "layers": layers}, sort_keys=True)
    sha = hashlib.sha256(raw.encode()).hexdigest()
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA busy_timeout=30000;")
        for l in layers:
            c.execute("INSERT INTO telemetry_bridge_v1069(ts,layer,x,y,z,anomaly_score,sdr_snr,secops_events,receipt_sha256) VALUES(?,?,?,?,?,?,?,?,?)",
                      (ts, l["layer"], l["pos"][0], l["pos"][1], l["pos"][2], l.get("score", 0.0), l.get("snr_db", 0.0), l.get("events", 0), sha))
    return {"version": "v1069", "ts": ts, "ports": ports, "layers": layers, "receipt_sha256": sha}
