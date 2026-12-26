#!/usr/bin/env python3
import datetime, json, pathlib, socket, sqlite3

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
CLUSTER_PORTS = [
    ("VDC-ALPHA", 8350), ("VDC-BETA", 8355), ("PC-GFX-DECK", 8365),
    ("MESH-3D", 8321), ("LEDGER-95", 8395), ("MERKLE-05", 8405),
    ("SEC-SQLVM", 8435), ("HONEYPOT", 8499), ("PC-WORKER", 8500),
]

def check_cluster_failover():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS node_quarantine (node TEXT PRIMARY KEY, port INTEGER, state TEXT, last_seen TEXT);")
    online, quarantined = [], []
    for name, pt in CLUSTER_PORTS:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.06)
            up = s.connect_ex(("127.0.0.1", pt)) == 0
        state = "ONLINE" if up else "QUARANTINED"
        (online if up else quarantined).append(f"{name}:{pt}")
        con.execute("INSERT OR REPLACE INTO node_quarantine (node, port, state, last_seen) VALUES (?, ?, ?, ?)", (name, pt, state, ts))
    con.commit()
    con.close()
    return {"ts": ts, "online_count": len(online), "quarantined": quarantined, "status": "OPTIMAL" if len(online) >= 5 else "DEGRADED"}

if __name__ == "__main__":
    print(json.dumps(check_cluster_failover(), indent=2))
