#!/usr/bin/env python3
import json
import os
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
PORT = 8395

WORKSTATIONS = [
    {
        "id": "vrla_4x_pro6000",
        "name": "VRLA Tech 4x RTX PRO 6000",
        "prebuilt_usd": 156000.00,
        "diy_est_usd": 118500.00,
        "cpu": "Threadripper PRO 9995WX (96c)",
        "gpus": "4x RTX PRO 6000 Blackwell Max-Q",
        "vram_gb": 384,
        "ram_gb": 1024,
        "psu_watts": 6400,
        "sustained_watts": 2850,
        "circuit_req": "240V / 30A Dedicated",
        "cooling": "Internal High-Static Airflow + Redundant PSU",
        "btu_hr": 9725
    },
    {
        "id": "yangcom_6x_pro6000",
        "name": "Yangcom 6x RTX PRO 6000",
        "prebuilt_usd": 135000.00,
        "diy_est_usd": 112000.00,
        "cpu": "Threadripper PRO 9975WX (64c)",
        "gpus": "6x RTX PRO 6000 Blackwell Server",
        "vram_gb": 576,
        "ram_gb": 512,
        "psu_watts": 6000,
        "sustained_watts": 3950,
        "circuit_req": "2x 240V / 20A Dedicated",
        "cooling": "External 9-Fan Alphacool Liquid Radiator",
        "btu_hr": 13478
    },
    {
        "id": "microless_4x_pro6000",
        "name": "Microless Extreme AI 4x",
        "prebuilt_usd": 125886.72,
        "diy_est_usd": 104200.00,
        "cpu": "Threadripper PRO 9995WX (96c)",
        "gpus": "4x RTX 6000 Blackwell 96GB",
        "vram_gb": 384,
        "ram_gb": 256,
        "psu_watts": 4200,
        "sustained_watts": 2700,
        "circuit_req": "240V / 20A Dedicated",
        "cooling": "Custom Open-Loop Water Cooling",
        "btu_hr": 9213
    },
    {
        "id": "mbpc_4x_pro6000",
        "name": "MBPC 4x RTX PRO 6000 Custom",
        "prebuilt_usd": 108999.99,
        "diy_est_usd": 99800.00,
        "cpu": "Threadripper PRO 9995WX (96c)",
        "gpus": "4x RTX PRO 6000 Blackwell Max-Q",
        "vram_gb": 384,
        "ram_gb": 512,
        "psu_watts": 3200,
        "sustained_watts": 2650,
        "circuit_req": "240V / 20A Dedicated",
        "cooling": "Multi-Radiator Liquid + Gen5 NVMe Heatsinks",
        "btu_hr": 9042
    },
    {
        "id": "gamertech_2x_pro6000",
        "name": "GamerTech Dual RTX PRO 6000",
        "prebuilt_usd": 78226.01,
        "diy_est_usd": 64500.00,
        "cpu": "Threadripper PRO 9965WX (24c)",
        "gpus": "2x RTX PRO 6000 Blackwell Max-Q",
        "vram_gb": 192,
        "ram_gb": 256,
        "psu_watts": 2000,
        "sustained_watts": 1480,
        "circuit_req": "240V / 15A or 120V / 20A Dedicated",
        "cooling": "AIO CPU + Blower/Max-Q Exhaust",
        "btu_hr": 5050
    },
    {
        "id": "nimo_1x_pro6000",
        "name": "NIMO AI Workstation Pro",
        "prebuilt_usd": 45499.00,
        "diy_est_usd": 38900.00,
        "cpu": "Threadripper PRO 9995WX (96c)",
        "gpus": "1x RTX PRO 6000 Blackwell 96GB",
        "vram_gb": 96,
        "ram_gb": 128,
        "psu_watts": 1600,
        "sustained_watts": 980,
        "circuit_req": "120V / 15A Standard Wall Outlet",
        "cooling": "360mm AIO Liquid + High-Airflow Chassis",
        "btu_hr": 3344
    },
    {
        "id": "clx_horus_9980x",
        "name": "CLX Horus Creator (9980X)",
        "prebuilt_usd": 36449.99,
        "diy_est_usd": 31200.00,
        "cpu": "Threadripper 9980X (64c)",
        "gpus": "1x RTX PRO 6000 Blackwell 96GB",
        "vram_gb": 96,
        "ram_gb": 256,
        "psu_watts": 1600,
        "sustained_watts": 920,
        "circuit_req": "120V / 15A Standard Wall Outlet",
        "cooling": "Custom Mid-Tower Liquid Loop",
        "btu_hr": 3139
    },
    {
        "id": "clx_horus_9970x",
        "name": "CLX Horus Creator (9970X)",
        "prebuilt_usd": 25389.99,
        "diy_est_usd": 22400.00,
        "cpu": "Threadripper 9970X (32c)",
        "gpus": "1x RTX PRO 6000 Blackwell 96GB",
        "vram_gb": 96,
        "ram_gb": 64,
        "psu_watts": 1300,
        "sustained_watts": 840,
        "circuit_req": "120V / 15A Standard Wall Outlet",
        "cooling": "360mm Liquid Cooled Mid-Tower",
        "btu_hr": 2866
    }
]

def init_db():
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS workstation_compute_matrix (
            id TEXT PRIMARY KEY,
            name TEXT,
            prebuilt_usd REAL,
            diy_est_usd REAL,
            diy_savings_usd REAL,
            cost_per_vram_gb REAL,
            vram_gb INTEGER,
            ram_gb INTEGER,
            sustained_watts INTEGER,
            circuit_req TEXT,
            btu_hr INTEGER,
            updated_at INTEGER
        )
    """)
    now = int(time.time())
    for w in WORKSTATIONS:
        savings = round(w["prebuilt_usd"] - w["diy_est_usd"], 2)
        c_vram = round(w["prebuilt_usd"] / w["vram_gb"], 2)
        conn.execute("""
            INSERT OR REPLACE INTO workstation_compute_matrix
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            w["id"], w["name"], w["prebuilt_usd"], w["diy_est_usd"],
            savings, c_vram, w["vram_gb"], w["ram_gb"],
            w["sustained_watts"], w["circuit_req"], w["btu_hr"], now
        ))
    conn.commit()
    conn.close()

class MatrixHandler(BaseHTTPRequestHandler):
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

        if self.path in ("/", "/api/workstation_matrix"):
            enriched = []
            for w in WORKSTATIONS:
                item = dict(w)
                item["diy_savings_usd"] = round(w["prebuilt_usd"] - w["diy_est_usd"], 2)
                item["usd_per_vram_gb"] = round(w["prebuilt_usd"] / w["vram_gb"], 2)
                item["daily_kwh_24_7"] = round((w["sustained_watts"] * 24) / 1000.0, 2)
                enriched.append(item)
            payload = json.dumps({
                "status": "ONLINE",
                "port": PORT,
                "node": "DC-ALPHA-COMPUTE-MATRIX",
                "total_tiers": len(enriched),
                "models": enriched
            }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_db()
    server = HTTPServer(("127.0.0.1", PORT), MatrixHandler)
    server.serve_forever()
