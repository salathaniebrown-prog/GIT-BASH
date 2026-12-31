#!/usr/bin/env python3
import json
import os
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
TUNNEL_FILE = BASE_DIR / "exports" / "active_tunnel_url.txt"
PORT = 8426

FABRIC_TOPOLOGY = {
    "version": "v812-hybrid-anycast-kvm",
    "anycast_plane": {
        "provider": "Cloudflare Global Anycast + Workers Edge",
        "metro_pops": 330,
        "routing": "BGP Anycast + Argo Smart Routing + Zero-Trust Tunnel",
        "serverless_fallback": "Edge KV + Durable Objects Read-Replica",
    },
    "vps_cluster_mesh": {
        "regions": ["us-east-iad", "us-central-ord", "eu-west-fra", "ap-northeast-nrt"],
        "transport": "WireGuard Mesh + FRRouting ECMP",
        "commodity_tuning": "BBRv3 congestion control, 10GbE virtio-net multiqueue, RPS/RFS",
    },
    "proxmox_kvm_plane": {
        "hypervisor": "Proxmox VE 8.x KVM / QEMU",
        "compute_nodes": [
            {"node": "pve-z8-01", "hardware": "HP Z8 Dual-Socket Xeon", "port": 8410},
            {"node": "pve-gpu-02", "hardware": "10x RTX 5060 Ti 160GB VRAM", "port": 8408},
            {"node": "pve-rack-02", "hardware": "48U Rack-02 PCIe Gen5 P2P", "port": 8422},
        ],
        "ha_quorum": "Corosync + Ceph RBD 3x Replication + Live Migration",
    },
}

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS anycast_pops (
                pop_code TEXT PRIMARY KEY,
                metro TEXT,
                tier TEXT,
                rtt_ms REAL,
                status TEXT,
                updated_at INTEGER
            )
        """)
        pops = [
            ("GSO", "Greensboro, NC (Sovereign Core)", "BARE_METAL_KVM", 0.4, "ACTIVE"),
            ("IAD", "Ashburn, VA (US-East Anycast)", "CLOUDFLARE_POP", 6.2, "ACTIVE"),
            ("ORD", "Chicago, IL (VPS Cluster Hub)", "VPS_ECMP", 18.5, "ACTIVE"),
            ("FRA", "Frankfurt, DE (EU Anycast)", "CLOUDFLARE_POP", 84.1, "ACTIVE"),
            ("NRT", "Tokyo, JP (APAC Serverless Edge)", "WORKERS_EDGE", 142.0, "STANDBY"),
        ]
        now = int(time.time())
        conn.executemany(
            "INSERT OR REPLACE INTO anycast_pops VALUES (?, ?, ?, ?, ?, ?)",
            [(p[0], p[1], p[2], p[3], p[4], now) for p in pops],
        )

def get_live_tunnel():
    if TUNNEL_FILE.exists():
        val = TUNNEL_FILE.read_text().strip()
        if val:
            return val
    return "http://127.0.0.1:8088"

class FabricHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _send(self, code, payload):
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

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

        if self.path in ("/", "/api/health", "/api/anycast"):
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                rows = conn.execute(
                    "SELECT pop_code, metro, tier, rtt_ms, status FROM anycast_pops"
                ).fetchall()
            self._send(200, {
                "status": "ONLINE",
                "active_ingress": get_live_tunnel(),
                "topology": FABRIC_TOPOLOGY,
                "metro_pops": [
                    {"pop": r[0], "metro": r[1], "tier": r[2], "rtt_ms": r[3], "status": r[4]}
                    for r in rows
                ],
            })
        else:
            self._send(404, {"error": "not_found"})

if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer(("0.0.0.0", PORT), FabricHandler).serve_forever()
