import os, json, time, math, sqlite3, hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

DIR = os.path.expanduser("~/projects/GIT-BASH/storage_shards")
SHARDS = ["shard_01_nvme.db", "shard_02_cxl.db", "shard_03_vault.db"]

def init():
    for s in SHARDS:
        c = sqlite3.connect(os.path.join(DIR, s))
        c.execute("PRAGMA journal_mode=WAL;")
        c.execute("CREATE TABLE IF NOT EXISTS blocks (id INTEGER PRIMARY KEY, domain TEXT, tag TEXT, payload TEXT, sha TEXT, ts REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, company TEXT, email TEXT, score INTEGER, subject TEXT, status TEXT, ts REAL)")
        c.commit()
        c.close()

def stats():
    out = []
    for i, s in enumerate(SHARDS):
        p = os.path.join(DIR, s)
        c = sqlite3.connect(p)
        b = c.execute("SELECT COUNT(*) FROM blocks").fetchone()[0]
        l = c.execute("SELECT COUNT(*) FROM leads").fetchone()[0]
        c.close()
        out.append({"node": f"STORE-0{i+1}", "shard": s, "rows": b, "leads": l})
    c3 = sqlite3.connect(os.path.join(DIR, "shard_03_vault.db"))
    last_lead = c3.execute("SELECT company, email, score FROM leads ORDER BY id DESC LIMIT 1").fetchone()
    c3.close()
    c2 = sqlite3.connect(os.path.join(DIR, "shard_02_cxl.db"))
    last_nasa = c2.execute("SELECT payload FROM blocks WHERE domain='NASA' ORDER BY id DESC LIMIT 1").fetchone()
    c2.close()
    return {
        "shards": out,
        "nasa": last_nasa[0] if last_nasa else "STANDBY",
        "lead": f"{last_lead[0]} ({last_lead[1]}) [{last_lead[2]}%]" if last_lead else "STANDBY"
    }

class H(BaseHTTPRequestHandler):
    def _send(self, d):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(d).encode())

    def do_GET(self):
        u = urlparse(self.path)
        op = parse_qs(u.query).get("op", ["ingest"])[0]
        t0 = time.time()
        if u.path == "/api/telemetry":
            return self._send(stats())
        if u.path == "/api/exec":
            if op == "nasa":
                frame = f"KEPLER-452B|FLUX={round(0.99+0.01*math.sin(t0),5)}"
                c = sqlite3.connect(os.path.join(DIR, "shard_02_cxl.db"))
                c.execute("INSERT INTO blocks (domain,tag,payload,sha,ts) VALUES ('NASA','EXO',?,?,?)", (frame, hashlib.sha256(frame.encode()).hexdigest(), t0))
                c.commit(); c.close()
            elif op == "lead":
                idx = int(t0 * 10) % 899 + 100
                co, em, sc = f"ApexSpace-{idx}", f"ops@apex{idx}.io", 85 + (idx % 15)
                c = sqlite3.connect(os.path.join(DIR, "shard_03_vault.db"))
                c.execute("INSERT INTO leads (company,email,score,subject,status,ts) VALUES (?,?,?,'Astra Mesh Brief','QUEUED',?)", (co, em, sc, t0))
                c.commit(); c.close()
            elif op == "compact":
                for s in SHARDS:
                    c = sqlite3.connect(os.path.join(DIR, s))
                    c.execute("PRAGMA wal_checkpoint(TRUNCATE);"); c.execute("VACUUM;"); c.close()
            else:
                p = f"NVME_{int(t0*1000)}"
                c = sqlite3.connect(os.path.join(DIR, "shard_01_nvme.db"))
                c.execute("INSERT INTO blocks (domain,tag,payload,sha,ts) VALUES ('NVME','BLK',?,?,?)", (p, hashlib.sha256(p.encode()).hexdigest(), t0))
                c.commit(); c.close()
            return self._send({"status": "OK", "op": op, "ms": round((time.time() - t0) * 1000, 1)})
        self._send({"service": "v1142", "port": 8375})

    def log_message(self, *a): return

if __name__ == "__main__":
    init()
    HTTPServer(("localhost", 8375), H).serve_forever()
