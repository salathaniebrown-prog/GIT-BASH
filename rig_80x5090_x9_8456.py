import json
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

def init_db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS physical_rigs (
            rig_id TEXT PRIMARY KEY,
            model TEXT,
            units INTEGER,
            hashrate_metric TEXT,
            power_watts INTEGER,
            status TEXT,
            updated_at REAL
        )
    """)
    now = time.time()
    rigs = [
        ("ASIC-X9-01", "Bitmain Antminer X9", 1, "1.00 MH/s (X11/Dash)", 2472, "ONLINE", now),
        ("GPU-5090-80X", "80-GPU RTX 5090 Open-Frame Rig", 80, "14.40 GH/s (Ethash/KawPow Eq.)", 46000, "ONLINE", now)
    ]
    conn.executemany("""
        INSERT OR REPLACE INTO physical_rigs
        (rig_id, model, units, hashrate_metric, power_watts, status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, rigs)
    conn.commit()
    conn.close()

class RigHandler(BaseHTTPRequestHandler):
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
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        if self.path in ("/", "/floor", "/status", "/health"):
            conn = sqlite3.connect(DB_PATH, timeout=10)
            rows = conn.execute("SELECT rig_id, model, units, hashrate_metric, power_watts, status FROM physical_rigs").fetchall()
            conn.close()
            total_watts = sum(r[4] for r in rows)
            payload = {
                "service": "RIG-80X5090-X9",
                "port": 8456,
                "status": "ONLINE",
                "total_power_kw": round(total_watts / 1000.0, 2),
                "rack_thermal_link": "http://127.0.0.1:8412",
                "hardware_twins": [
                    {
                        "rig_id": r[0],
                        "model": r[1],
                        "units": r[2],
                        "hashrate": r[3],
                        "power_w": r[4],
                        "status": r[5]
                    } for r in rows
                ]
            }
            body = json.dumps(payload, indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_db()
    HTTPServer(("127.0.0.1", 8456), RigHandler).serve_forever()
