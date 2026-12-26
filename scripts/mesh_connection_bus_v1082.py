import json, socket, sqlite3, time, hashlib, urllib.request
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
PORTS = [
    (8090, "FORENSIC_VAULT", "http"),
    (8321, "OPENUSD_3D_TWIN", "http"),
    (8350, "VDC_CHROME_PORTAL", "http"),
    (8366, "MASTER_CONTROL_DECK", "http"),
    (8435, "HYPERVISOR_GUARD", "http"),
    (8499, "SSH_HONEYPOT_TRAP", "tcp"),
    (3890, "ACTIVE_DIR_LDAPV3", "tcp")
]
def _lan_ip():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("8.8.8.8", 80)); return sock.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        sock.close()
def probe_connections():
    ts = round(time.time(), 2)
    ip = _lan_ip()
    links = []
    for port, role, proto in PORTS:
        t0 = time.perf_counter()
        ok = False; detail = "DOWN"
        try:
            if proto == "http":
                code = urllib.request.urlopen(f"http://localhost:{port}/", timeout=1.2).getcode()
                ok = (code == 200); detail = f"HTTP_{code}"
            else:
                c = socket.create_connection(("localhost", port), timeout=1.0)
                c.close(); ok = True; detail = "TCP_ESTABLISHED"
        except Exception as e:
            detail = type(e).__name__
        ms = round((time.perf_counter() - t0) * 1000, 2)
        links.append({"port": port, "role": role, "proto": proto, "connected": ok, "latency_ms": ms, "state": detail, "lan_url": f"{proto}://{ip}:{port}"})
    up_cnt = sum(1 for x in links if x["connected"])
    sha = hashlib.sha256(json.dumps({"ts": ts, "up": up_cnt, "links": links}, sort_keys=True).encode()).hexdigest()
    with sqlite3.connect(DB_PATH, timeout=30) as db:
        db.execute("PRAGMA journal_mode=WAL;"); db.execute("PRAGMA busy_timeout=30000;")
        db.execute("CREATE TABLE IF NOT EXISTS mesh_connections_v1082 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, lan_ip TEXT, connected_count INT, total_ports INT, matrix_json TEXT, receipt_sha256 TEXT)")
        db.execute("INSERT INTO mesh_connections_v1082(ts,lan_ip,connected_count,total_ports,matrix_json,receipt_sha256) VALUES(?,?,?,?,?,?)", (ts, ip, up_cnt, len(links), json.dumps(links), sha))
    return {"version": "v1082", "ts": ts, "lan_ip": ip, "connected": up_cnt, "total": len(links), "mesh_health_pct": round((up_cnt / len(links)) * 100, 1), "links": links, "receipt_sha256": sha}
