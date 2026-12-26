import os, json, time, sqlite3, subprocess
from http.server import BaseHTTPRequestHandler, HTTPServer

DB = os.path.expanduser("~/projects/GIT-BASH/storage_shards/shard_03_vault.db")
GMAIL_BUS = os.path.expanduser("~/projects/GIT-BASH/scripts/auth_gmail_bus.py")

def dispatch_queued():
    if not os.path.exists(DB):
        return {"status": "NO_DB", "sent": 0}
    c = sqlite3.connect(DB)
    rows = c.execute("SELECT id, company, email, subject FROM leads WHERE status='QUEUED' LIMIT 5").fetchall()
    sent = 0
    for r in rows:
        lid, co, em, subj = r
        body = f"Hello {co} team, connecting regarding Astra Sovereign Storage & Telemetry Mesh."
        if os.path.exists(GMAIL_BUS):
            subprocess.Popen(["python3", GMAIL_BUS, "--to", em, "--subject", subj, "--body", body])
        c.execute("UPDATE leads SET status='DISPATCHED' WHERE id=?", (lid,))
        sent += 1
    c.commit()
    c.close()
    return {"status": "OK", "dispatched": sent, "ts": int(time.time())}

class Bridge(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(dispatch_queued()).encode())
    def log_message(self, *a): return

if __name__ == "__main__":
    HTTPServer(("localhost", 8376), Bridge).serve_forever()
