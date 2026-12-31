import json
import sqlite3
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"
RACK03_CAP_KW = 50.20

def init_rack03():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS rack03_direct_state (
            slot_id TEXT PRIMARY KEY,
            hardware TEXT,
            kw_draw REAL,
            coolant_c REAL,
            throttle_pct INTEGER,
            mesh_pos TEXT,
            synced_at REAL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS workstation_nodes (
            node_id TEXT PRIMARY KEY,
            chassis TEXT,
            vram_gb INTEGER,
            sys_ram_gb INTEGER,
            nvme_tb INTEGER,
            power_w INTEGER,
            role TEXT,
            updated_at REAL
        )
    """)
    conn.commit()
    conn.close()

def read_port(port):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}", timeout=1.0) as r:
            return json.loads(r.read().decode())
    except Exception:
        return {}

def sync_tick():
    rigs = read_port(8456)
    rack03 = read_port(8452)
    rail = read_port(8412)

    raw_kw = float(rigs.get("total_power_kw", RACK03_CAP_KW))
    ats_limit = float(rack03.get("microgrid_limit_kw", rail.get("rack03_limit_kw", RACK03_CAP_KW)))
    coolant_c = float(rack03.get("coolant_temp_c", 31.4))

    throttle = 100 if raw_kw <= ats_limit else max(50, int((ats_limit / raw_kw) * 100))
    eff = throttle / 100.0
    now = time.time()

    slots = [
        ("RACK03-SLOT-A", "80x RTX 5090 Open-Frame Rig", round(46.00 * eff, 2), coolant_c, throttle, "[14.5,1.2,-6.0]", now),
        ("RACK03-SLOT-B", "Bitmain Antminer X9 (1 MH/s)", round(2.47 * eff, 2), coolant_c, throttle, "[14.5,3.6,-6.0]", now),
        ("RACK03-SLOT-C", "Corsair 9000D Custom Build (96GB VRAM | 256GB RAM | 36TB SSD)", round(1.65 * eff, 2), coolant_c, throttle, "[14.5,0.6,-3.2]", now),
    ]

    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.executemany("""
        INSERT OR REPLACE INTO rack03_direct_state
        (slot_id, hardware, kw_draw, coolant_c, throttle_pct, mesh_pos, synced_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, slots)
    conn.execute("""
        INSERT OR REPLACE INTO workstation_nodes
        (node_id, chassis, vram_gb, sys_ram_gb, nvme_tb, power_w, role, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, ("WS-9000D-PRIME", "Corsair Obsidian 9000D Super-Tower", 96, 256, 36, int(1650 * eff), "AI_COMMAND_&_NVME_CACHE", now))
    conn.commit()
    conn.close()
    return slots

class Rack03SyncHandler(BaseHTTPRequestHandler):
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

        slots = sync_tick()
        payload = {
            "rack": "RACK-03",
            "mode": "DIRECT_WAL_AUTOSYNC",
            "ats_port": 8452,
            "rail_port": 8412,
            "workstation_node": {
                "node_id": "WS-9000D-PRIME",
                "chassis": "Corsair 9000D Super-Tower",
                "vram_gb": 96,
                "system_ram_gb": 256,
                "nvme_ssd_tb": 36,
                "mesh_pos": [14.5, 0.6, -3.2]
            },
            "slots": [
                {
                    "slot_id": s[0],
                    "hardware": s[1],
                    "kw_draw": s[2],
                    "coolant_c": s[3],
                    "throttle_pct": s[4],
                    "mesh_pos": json.loads(s[5]),
                    "synced_at": s[6]
                } for s in slots
            ]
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
    init_rack03()
    sync_tick()
    HTTPServer(("127.0.0.1", 8460), Rack03SyncHandler).serve_forever()
