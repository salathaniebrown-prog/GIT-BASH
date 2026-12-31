#!/usr/bin/env python3
import json
import os
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
PORT = 8395

CLOUD_VMS = [
    {"id": "aws_u7in_32tb", "provider": "AWS", "instance": "u7in-32tb.224xlarge", "tier": "In-Memory DB", "hr_usd": 360.99, "mo_usd": 263522.70, "vcpus": 896, "ram_gb": 32768, "gpus": "None", "vram_gb": 0, "net_gbps": 200},
    {"id": "aws_u7in_24tb", "provider": "AWS", "instance": "u7in-24tb.224xlarge", "tier": "In-Memory DB", "hr_usd": 270.73, "mo_usd": 197632.90, "vcpus": 896, "ram_gb": 24576, "gpus": "None", "vram_gb": 0, "net_gbps": 100},
    {"id": "aws_p6_b300", "provider": "AWS", "instance": "p6-b300.48xlarge", "tier": "AI Supercompute", "hr_usd": 142.42, "mo_usd": 103966.60, "vcpus": 192, "ram_gb": 2048, "gpus": "8x NVIDIA B300", "vram_gb": 2304, "net_gbps": 3200},
    {"id": "gcp_a4_highgpu_8g", "provider": "GCP", "instance": "a4-highgpu-8g", "tier": "AI Supercompute", "hr_usd": 118.56, "mo_usd": 86548.80, "vcpus": 224, "ram_gb": 3968, "gpus": "8x NVIDIA B200", "vram_gb": 1440, "net_gbps": 3200},
    {"id": "aws_p6_b200", "provider": "AWS", "instance": "p6-b200.48xlarge", "tier": "AI Supercompute", "hr_usd": 113.93, "mo_usd": 83168.90, "vcpus": 192, "ram_gb": 2048, "gpus": "8x NVIDIA B200", "vram_gb": 1440, "net_gbps": 3200},
    {"id": "azure_nd96isr_h200", "provider": "Azure", "instance": "ND96isr_H200_v5", "tier": "AI Supercompute", "hr_usd": 110.24, "mo_usd": 80475.20, "vcpus": 96, "ram_gb": 1850, "gpus": "8x NVIDIA H200", "vram_gb": 1128, "net_gbps": 3200},
    {"id": "azure_nd128isr_gb200", "provider": "Azure", "instance": "ND128isr_GB200_v6", "tier": "AI Supercompute", "hr_usd": 108.16, "mo_usd": 78956.80, "vcpus": 128, "ram_gb": 1728, "gpus": "4x NVIDIA GB200", "vram_gb": 744, "net_gbps": 3200},
    {"id": "azure_m416ms_v2", "provider": "Azure", "instance": "Standard_M416ms_v2", "tier": "In-Memory DB", "hr_usd": 99.15, "mo_usd": 72379.50, "vcpus": 416, "ram_gb": 11673, "gpus": "None", "vram_gb": 0, "net_gbps": 30}
]

def init_db():
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS cloud_vm_matrix (
            id TEXT PRIMARY KEY,
            provider TEXT,
            instance TEXT,
            tier TEXT,
            hr_usd REAL,
            mo_usd REAL,
            vcpus INTEGER,
            ram_gb INTEGER,
            gpus TEXT,
            vram_gb INTEGER,
            net_gbps INTEGER,
            updated_at INTEGER
        )
    """)
    now = int(time.time())
    for vm in CLOUD_VMS:
        conn.execute("""
            INSERT OR REPLACE INTO cloud_vm_matrix
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            vm["id"], vm["provider"], vm["instance"], vm["tier"],
            vm["hr_usd"], vm["mo_usd"], vm["vcpus"], vm["ram_gb"],
            vm["gpus"], vm["vram_gb"], vm["net_gbps"], now
        ))
    conn.commit()
    conn.close()

class UnifiedMatrixHandler(BaseHTTPRequestHandler):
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

        conn = sqlite3.connect(DB_PATH, timeout=15)
        conn.row_factory = sqlite3.Row
        hw = [dict(r) for r in conn.execute("SELECT * FROM workstation_compute_matrix").fetchall()] if self._table_exists(conn, "workstation_compute_matrix") else []
        vms = [dict(r) for r in conn.execute("SELECT * FROM cloud_vm_matrix").fetchall()]
        conn.close()

        if self.path in ("/", "/api/matrix", "/api/workstation_matrix"):
            payload = json.dumps({
                "status": "ONLINE",
                "port": PORT,
                "node": "DC-ALPHA-UNIFIED-MATRIX",
                "on_prem_workstations": hw,
                "cloud_vms": vms
            }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
        else:
            self.send_response(404)
            self.end_headers()

    def _table_exists(self, conn, name):
        cur = conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (name,))
        return cur.fetchone() is not None

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    init_db()
    HTTPServer(("127.0.0.1", PORT), UnifiedMatrixHandler).serve_forever()
