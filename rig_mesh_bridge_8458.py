import json
import sqlite3
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"
MAX_KW_CAP = 48.47

def init_bridge_db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS rig_payout_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source_rig TEXT,
            algo TEXT,
            credited_astra REAL,
            power_kw REAL,
            throttle_pct INTEGER,
            ts REAL
        )
    """)
    conn.commit()
    conn.close()

def fetch_json(url, timeout=2.0):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            return json.loads(resp.read().decode())
    except Exception:
        return None

def bridge_loop():
    while True:
        rig_data = fetch_json("http://127.0.0") or {}
        rail_data = fetch_json("http://127.0.0") or {}

        total_kw = float(rig_data.get("total_power_kw", 48.47))
        microgrid_limit_kw = float(rail_data.get("rack03_limit_kw", MAX_KW_CAP))

        # Auto-cap 48.47 kW load if Rack-03 microgrid limit drops
        if total_kw > microgrid_limit_kw and total_kw > 0:
            throttle_pct = max(50, int((microgrid_limit_kw / total_kw) * 100))
        else:
            throttle_pct = 100

        # Calculate 5-second yield credit for :8384 Harvester & :8382 AMM-Crypto
        eff = throttle_pct / 100.0
        payout_astra = round((0.0425 * eff), 6)

        conn = sqlite3.connect(DB_PATH, timeout=10)
        conn.execute("""
            INSERT INTO rig_payout_ledger (source_rig, algo, credited_astra, power_kw, throttle_pct, ts)
            VALUES (?, ?, ?, ?, ?, ?)
        """, ("80x5090+X9", "MULTI-ALGO", payout_astra, round(total_kw * eff, 2), throttle_pct, time.time()))
        conn.commit()
        conn.close()
        time.sleep(5)

class BridgeHandler(BaseHTTPRequestHandler):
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

        conn = sqlite3.connect(DB_PATH, timeout=10)
        row = conn.execute(
            "SELECT credited_astra, power_kw, throttle_pct, ts FROM rig_payout_ledger ORDER BY id DESC LIMIT 1"
        ).fetchone()
        total_harvested = conn.execute("SELECT COALESCE(SUM(credited_astra), 0) FROM rig_payout_ledger").fetchone()[0]
        conn.close()

        astra_tick, active_kw, throttle_pct, ts = row if row else (0.0, 48.47, 100, time.time())

        if self.path == "/nodes3d":
            payload = {
                "cockpit_port": 8321,
                "nodes": [
                    {
                        "id": "RACK03-80X5090",
                        "label": "80x RTX 5090 Rig",
                        "pos": [14.5, 1.2, -6.0],
                        "scale": [2.4, 2.2, 1.2],
                        "color": "#00ffcc" if throttle_pct == 100 else "#ffaa00",
                        "kw": round(active_kw * 0.949, 2),
                        "throttle_pct": throttle_pct
                    },
                    {
                        "id": "RACK03-X9-01",
                        "label": "Antminer X9 (1 MH/s)",
                        "pos": [14.5, 3.6, -6.0],
                        "scale": [1.1, 0.8, 0.9],
                        "color": "#38bdf8",
                        "kw": round(active_kw * 0.051, 2),
                        "throttle_pct": throttle_pct
                    }
                ]
            }
        else:
            payload = {
                "bridge": "RIG-MESH-BRIDGE",
                "port": 8458,
                "rail_8412_sync": {"active_kw": active_kw, "cap_kw": MAX_KW_CAP, "throttle_pct": throttle_pct},
                "harvester_8384": {"last_tick_astra": astra_tick, "session_harvested_astra": round(total_harvested, 4)},
                "amm_crypto_8382": {"pool_feed_ready": True, "route": "/payouts"},
                "spatial_3d_8321": {"endpoint": "http://127.0.0"},
                "updated_at": ts
            }

        body = json.dumps(payload, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_bridge_db()
    threading.Thread(target=bridge_loop, daemon=True).start()
    HTTPServer(("127.0.0.1", 8458), BridgeHandler).serve_forever()
