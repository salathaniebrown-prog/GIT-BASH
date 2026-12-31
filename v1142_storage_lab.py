import os
import json
import time
import sqlite3
import hashlib
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

HOME = os.path.expanduser("~")
REPOS = [
    os.path.join(HOME, "projects", "GIT-BASH"),
    os.path.join(HOME, "astra-enterprise-core"),
    os.path.join(HOME, "alstra-workspace", "live-command-center"),
]
SHARD_DIR = os.path.join(HOME, "projects", "GIT-BASH", "storage_shards")
os.makedirs(SHARD_DIR, exist_ok=True)
SHARDS = ["shard_01_nvme.db", "shard_02_cxl.db", "shard_03_vault.db"]

def init_shards():
    for s in SHARDS:
        path = os.path.join(SHARD_DIR, s)
        conn = sqlite3.connect(path)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS blocks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tag TEXT,
                payload TEXT,
                sha256 TEXT,
                ts REAL
            )
        """)
        conn.commit()
        conn.close()

def shard_telemetry():
    stats = []
    for idx, s in enumerate(SHARDS):
        path = os.path.join(SHARD_DIR, s)
        size_kb = round(os.path.getsize(path) / 1024.0, 2) if os.path.exists(path) else 0.0
        conn = sqlite3.connect(path)
        rows = conn.execute("SELECT COUNT(*) FROM blocks").fetchone()[0]
        wal = conn.execute("PRAGMA journal_mode").fetchone()[0]
        conn.close()
        stats.append({
            "node": f"STORE-0{idx+1}",
            "shard": s,
            "size_kb": size_kb,
            "rows": rows,
            "wal": wal.upper(),
            "capacity_pb": 64.0
        })
    return stats

def exec_op(action, tag="LAB_BLOCK"):
    t0 = time.time()
    if action == "ingest":
        payload = f"SYNTH_FRAME_{int(t0*1000)}"
        digest = hashlib.sha256(payload.encode()).hexdigest()
        target = os.path.join(SHARD_DIR, SHARDS[int(t0) % len(SHARDS)])
        conn = sqlite3.connect(target)
        conn.execute("INSERT INTO blocks (tag, payload, sha256, ts) VALUES (?, ?, ?, ?)",
                     (tag, payload, digest, t0))
        conn.commit()
        conn.close()
    elif action == "compact":
        for s in SHARDS:
            conn = sqlite3.connect(os.path.join(SHARD_DIR, s))
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            conn.execute("VACUUM;")
            conn.close()
    return {"status": "OK", "action": action, "latency_ms": round((time.time() - t0) * 1000, 2)}

class LabHandler(BaseHTTPRequestHandler):
    def _send(self, code, data, ctype="application/json"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write((data if isinstance(data, str) else json.dumps(data)).encode("utf-8"))

    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        if parsed.path == "/api/telemetry":
            self._send(200, {
                "cluster": "GIANT-STORAGE-LAB-V1142",
                "total_virtual_pb": 192.0,
                "repos_synced": [r for r in REPOS if os.path.exists(r)],
                "shards": shard_telemetry()
            })
        elif parsed.path == "/api/exec":
            act = qs.get("op", ["ingest"])[0]
            self._send(200, exec_op(act))
        else:
            self._send(200, {"service": "v1142_storage_lab", "port": 8375})

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_shards()
    server = HTTPServer(("localhost", 8375), LabHandler)
    print("Storage Lab Execution Backend live on http://localhost:8375")
    server.serve_forever()
