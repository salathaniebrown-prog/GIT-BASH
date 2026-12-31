import json
import math
import sqlite3
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"
LOCAL_ALERT_WEBHOOK = "http://localhost:8088/api/alerts"

STATE = {
    "core_identity": "SALATHOCTO-PRIME",
    "trl_level": "TRL-7 (Operational Prototype in Virtual & Physical VDC)",
    "lidar_array": {
        "scanner_nodes": 4,
        "point_cloud_hz": 20,
        "rack03_clearance_mm": 1240,
        "scan_radius_m": 4.2,
        "thermal_anomaly_detected": False
    },
    "neurpac_robotics": [
        {
            "unit_id": "NEURPAC-01",
            "zone": "DC-ALPHA-AISLE-3",
            "task": "80x5090_OPTICAL_INSPECT",
            "battery_pct": 94,
            "pos": [12.8, 0.45, -6.0]
        },
        {
            "unit_id": "NEURPAC-02",
            "zone": "DC-BETA-COOLANT-MANIFOLD",
            "task": "PCM_VALVE_VERIFY",
            "battery_pct": 91,
            "pos": [16.2, 0.45, -6.0]
        }
    ],
    "ai_agents": {
        "active_models": ["ALSTRA-CORE", "SALATHOCTO-PRIME", "NEURPAC-NAV-V7"],
        "autonomous_ops": "ACTIVE"
    },
    "alert_dispatch": {
        "queue_mode": "LOCAL_WAL_OUTBOX",
        "webhook_target": LOCAL_ALERT_WEBHOOK,
        "alert_count": 0,
        "last_alert": "NONE"
    }
}

def init_trl7_db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS trl7_salathocto_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            core_id TEXT,
            lidar_hz INTEGER,
            neurpac_online INTEGER,
            agent_status TEXT,
            updated_at REAL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS local_alert_outbox (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT,
            payload_json TEXT,
            status TEXT,
            created_at REAL
        )
    """)
    conn.commit()
    conn.close()

def dispatch_local_alert(conn, subject, details):
    now = time.time()
    payload_str = json.dumps(details)
    conn.execute(
        "INSERT INTO local_alert_outbox (subject, payload_json, status, created_at) VALUES (?, ?, ?, ?)",
        (subject, payload_str, "QUEUED_LOCAL", now)
    )
    STATE["alert_dispatch"]["alert_count"] += 1
    STATE["alert_dispatch"]["last_alert"] = subject

    try:
        req = urllib.request.Request(
            LOCAL_ALERT_WEBHOOK,
            data=json.dumps({"origin": "SALATHOCTO-PRIME", "subject": subject, "details": details}).encode(),
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        urllib.request.urlopen(req, timeout=0.8)
    except Exception:
        pass

def telemetry_tick():
    step = 0.0
    last_alert_ts = 0.0
    while True:
        step += 0.25
        # Smooth patrol sweep along Rack-03 aisle (Z from -8.5 to -3.5)
        z1 = round(-6.0 + math.sin(step) * 2.4, 2)
        z2 = round(-6.0 - math.sin(step) * 2.4, 2)
        STATE["neurpac_robotics"][0]["pos"] = [12.8, 0.45, z1]
        STATE["neurpac_robotics"][1]["pos"] = [16.2, 0.45, z2]
        STATE["lidar_array"]["scan_radius_m"] = round(3.8 + abs(math.cos(step)) * 1.4, 2)

        # Read live Rack-03 thermal state from :8462
        coolant_out = 31.4
        try:
            with urllib.request.urlopen("http://localhost:8462/", timeout=0.8) as r:
                phys = json.loads(r.read().decode())
            coolant_out = float(phys.get("immersion_loop", {}).get("outlet_c", 31.4))
        except Exception:
            pass

        clearance = STATE["lidar_array"]["rack03_clearance_mm"]
        anomaly = (coolant_out >= 38.0) or (clearance < 800)
        STATE["lidar_array"]["thermal_anomaly_detected"] = anomaly

        conn = sqlite3.connect(DB_PATH, timeout=10)
        if anomaly and (time.time() - last_alert_ts) > 30:
            dispatch_local_alert(conn, "RACK03_THRESHOLD_BREACH", {
                "coolant_out_c": coolant_out,
                "lidar_clearance_mm": clearance
            })
            last_alert_ts = time.time()

        conn.execute("""
            INSERT OR REPLACE INTO trl7_salathocto_state
            (id, core_id, lidar_hz, neurpac_online, agent_status, updated_at)
            VALUES (1, ?, ?, ?, ?, ?)
        """, (
            STATE["core_identity"],
            STATE["lidar_array"]["point_cloud_hz"],
            len(STATE["neurpac_robotics"]),
            STATE["ai_agents"]["autonomous_ops"],
            time.time()
        ))
        conn.commit()
        conn.close()
        time.sleep(2)

class TRL7Handler(BaseHTTPRequestHandler):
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

        body = json.dumps({
            "service": "TRL7-SALATHOCTO-PRIME-BUS",
            "port": 8468,
            **STATE
        }, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_trl7_db()
    threading.Thread(target=telemetry_tick, daemon=True).start()
    HTTPServer(("127.0.0.1", 8468), TRL7Handler).serve_forever()
