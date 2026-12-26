#!/usr/bin/env python3
import datetime, json, pathlib, socket, sqlite3, urllib.request

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"

NODES = [
    {"id": "NODE-01-PRIMARY", "role": "Master Hypervisor + SQLite WAL + VDC", "host": "127.0.0.1", "port": 8366, "mode": "ACTIVE_PRIMARY"},
    {"id": "NODE-02-RAM-WORKER", "role": "Zero-Disk RAM-Only Mail Replacement Node", "host": "127.0.0.1", "port": 8360, "mode": "STANDBY_MAIL_ARRIVAL"},
    {"id": "NODE-03-PC-GPU-RIG", "role": "Multi-GPU ComfyUI + OpenUSD + Tensor Worker", "host": "127.0.0.1", "port": 8500, "mode": "PC_WORKER_BRIDGE"},
]

def sync_cluster_nodes():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS cluster_nodes (node_id TEXT PRIMARY KEY, role TEXT, endpoint TEXT, state TEXT, last_check TEXT);")
    results = []
    for n in NODES:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(0.08)
            up = s.connect_ex((n["host"], n["port"])) == 0
        state = "ONLINE" if up else n["mode"]
        ep = f"http://{n['host']}:{n['port']}"
        con.execute("INSERT OR REPLACE INTO cluster_nodes (node_id, role, endpoint, state, last_check) VALUES (?, ?, ?, ?, ?)", (n["id"], n["role"], ep, state, ts))
        results.append({"id": n["id"], "port": n["port"], "state": state, "role": n["role"]})
    con.commit()
    con.close()
    return {"ts": ts, "cluster": "ASTRA-PIEDMONT-MULTI-NODE", "nodes": results}

if __name__ == "__main__":
    print(json.dumps(sync_cluster_nodes(), indent=2))
