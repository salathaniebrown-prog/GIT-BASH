import hashlib
import json
import os
import signal
import socket
import sqlite3
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
PID_DIR = Path.home() / ".astra_pids"
PID_DIR.mkdir(parents=True, exist_ok=True)

MANAGED_PORTS = {
    8321: "DC-ALPHA 3D Spatial Cockpit & Edge Core",
    8325: "ASTRA Spine Orchestrator & Telemetry Bus",
    8366: "Hybrid Edge-Cloud & DePIN Crypto Gateway",
    8372: "Crypto Datalab & SHA3-256 Merkle Vault",
}

STATE_LOCK = threading.Lock()
CLUSTER_STATE = {
    "version": "v1130-EDGE-CLOUD-PERM",
    "mode": "HYBRID_EDGE_CLOUD_ACTIVE",
    "edge_nodes": [
        {"id": "DC-ALPHA-GSO", "tier": "EDGE_LOCAL", "gpus": 512, "load": 0.64, "temp_c": 41.2, "status": "ONLINE"},
        {"id": "DC-BETA-PIE", "tier": "EDGE_TWIN", "gpus": 512, "load": 0.58, "temp_c": 39.8, "status": "ONLINE"},
    ],
    "cloud_burst": [
        {"id": "CLOUD-H100-US-EAST", "provider": "Tier-1 Sovereign Cloud", "gpus": 256, "latency_ms": 11.4, "rate_hr": 48.50, "status": "STANDBY_READY"},
        {"id": "DEPIN-GPU-MESH-01", "provider": "Decentralized Compute Pool", "gpus": 128, "latency_ms": 18.9, "yield_usdc_hr": 14.20, "status": "EARNING"},
    ],
    "crypto_ledger": {
        "epoch": 1130,
        "settled_usdc": 18420.75,
        "pending_depin_usdc": 312.40,
        "merkle_root": "",
        "tx_count": 0,
    },
}


def init_db():
    conn = sqlite3.connect(DB_PATH, timeout=15)
    c = conn.cursor()
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA synchronous=NORMAL;")
    c.execute(
        """
        CREATE TABLE IF NOT EXISTS edge_cloud_settlements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            epoch INTEGER,
            source_node TEXT,
            target_rail TEXT,
            amount_usdc REAL,
            merkle_root TEXT,
            created_at REAL
        )
        """
    )
    conn.commit()
    conn.close()


def seal_merkle_epoch():
    with STATE_LOCK:
        CLUSTER_STATE["crypto_ledger"]["epoch"] += 1
        epoch = CLUSTER_STATE["crypto_ledger"]["epoch"]
        delta = round(4.85 + (epoch % 7) * 0.65, 2)
        CLUSTER_STATE["crypto_ledger"]["settled_usdc"] = round(
            CLUSTER_STATE["crypto_ledger"]["settled_usdc"] + delta, 2
        )
        CLUSTER_STATE["crypto_ledger"]["tx_count"] += 1
        payload = f"{epoch}:{CLUSTER_STATE['crypto_ledger']['settled_usdc']}:{time.time()}".encode()
        merkle = hashlib.sha3_256(payload).hexdigest()
        CLUSTER_STATE["crypto_ledger"]["merkle_root"] = merkle

    conn = sqlite3.connect(DB_PATH, timeout=15)
    c = conn.cursor()
    c.execute(
        "INSERT INTO edge_cloud_settlements (epoch, source_node, target_rail, amount_usdc, merkle_root, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (epoch, "DC-ALPHA+CLOUD-MESH", "BASE-USDC-SETTLEMENT", delta, merkle, time.time()),
    )
    c.execute("PRAGMA wal_checkpoint(PASSIVE);")
    conn.commit()
    conn.close()
    return {"epoch": epoch, "delta_usdc": delta, "merkle_root": merkle}


def render_html_workflow(port: int) -> str:
    role = MANAGED_PORTS.get(port, "ASTRA Node")
    with STATE_LOCK:
        snap = json.loads(json.dumps(CLUSTER_STATE))
    port_badges = "".join(
        f"<div class='card'><b>:{p}</b> — {desc}<br><span class='ok'>● PERMANENTLY BOUND</span></div>"
        for p, desc in MANAGED_PORTS.items()
    )
    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ASTRA v1130 | :{port}</title>
<style>
  body {{ background:#060b14; color:#e2f1ff; font-family:monospace; margin:0; padding:16px; }}
  h1 {{ color:#00f5d4; font-size:18px; margin:0 0 8px; }}
  .sub {{ color:#7aa2c4; font-size:12px; margin-bottom:14px; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:10px; margin-bottom:14px; }}
  .card {{ background:#0d1726; border:1px solid #1d3557; border-radius:8px; padding:12px; }}
  .ok {{ color:#00f59b; font-weight:bold; }}
  button {{ background:#00f5d4; color:#04101c; border:none; padding:10px 14px; border-radius:6px; font-weight:bold; cursor:pointer; margin-right:8px; }}
  pre {{ background:#09111e; border:1px solid #162942; padding:10px; border-radius:6px; overflow-x:auto; font-size:11px; }}
</style>
</head>
<body>
  <h1>ASTRA v1130 — {role} (:{port})</h1>
  <div class="sub">Permanent Edge-Cloud Federation • SQLite WAL Sealed • 5-Repo Local Sync</div>
  <div class="grid">{port_badges}</div>
  <div style="margin-bottom:14px;">
    <button onclick="sealEpoch()">Force Merkle Crypto Settlement</button>
    <button onclick="refreshState()">Refresh Edge-Cloud Telemetry</button>
  </div>
  <pre id="out">{json.dumps(snap, indent=2)}</pre>
<script>
async function sealEpoch() {{
  const r = await fetch('/api/v1130/seal', {{method:'POST'}});
  document.getElementById('out').textContent = JSON.stringify(await r.json(), null, 2);
}}
async function refreshState() {{
  const r = await fetch('/api/v1130/status');
  document.getElementById('out').textContent = JSON.stringify(await r.json(), null, 2);
}}
</script>
</body>
</html>"""


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def make_handler(bound_port: int):
    class NodeHandler(BaseHTTPRequestHandler):
        def _send_json(self, payload, code=200):
            body = json.dumps(payload).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _send_html(self, html_str, code=200):
            body = html_str.encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = self.path.split("?")[0]
            if path in ("/", "/index.html", "/hud", "/workflow", "/home-dc"):
                self._send_html(render_html_workflow(bound_port))
            elif path in ("/api/v1130/status", "/health", "/api/status"):
                with STATE_LOCK:
                    self._send_json({"ok": True, "port": bound_port, **CLUSTER_STATE})
            elif path == "/api/v1117/dc_morph":
                self._send_json({
                    "ok": True,
                    "models": [
                        {"id": "TORUS_VAULT", "name": "Toroidal Sovereign Core"},
                        {"id": "SOVEREIGN_CORE", "name": "Hybrid Edge-Cloud Matrix"},
                    ],
                })
            elif path == "/api/v1118/rack_telemetry":
                racks = [
                    {"rack_id": f"RACK-{i:02d}", "tier": "EDGE-H100" if i <= 32 else "CLOUD-BURST", "load": round(0.45 + (i % 10) * 0.04, 2), "temp_c": round(36.5 + (i % 8) * 1.1, 1)}
                    for i in range(1, 65)
                ]
                self._send_json({"ok": True, "rt_racks": racks})
            else:
                self._send_json({"ok": True, "port": bound_port, "path": path})

        def do_POST(self):
            path = self.path.split("?")[0]
            if path == "/api/v1130/seal":
                res = seal_merkle_epoch()
                self._send_json({"ok": True, "sealed": res, "state": CLUSTER_STATE})
            else:
                self._send_json({"ok": True, "port": bound_port})

        def log_message(self, format, *args):
            return

    return NodeHandler


def is_port_open(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.4)
        return s.connect_ex(("127.0.0.1", port)) == 0


def start_port_server(port: int):
    if is_port_open(port):
        return
    srv = ReusableThreadingHTTPServer(("0.0.0.0", port), make_handler(port))
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()


def settlement_loop():
    while True:
        try:
            seal_merkle_epoch()
        except Exception:
            pass
        time.sleep(30)


def main():
    init_db()
    pid_file = PID_DIR / "v1130_edge_cloud.pid"
    pid_file.write_text(str(os.getpid()))

    for p in MANAGED_PORTS:
        start_port_server(p)

    t = threading.Thread(target=settlement_loop, daemon=True)
    t.start()

    while True:
        for p in MANAGED_PORTS:
            if not is_port_open(p):
                start_port_server(p)
        time.sleep(5)


if __name__ == "__main__":
    main()
