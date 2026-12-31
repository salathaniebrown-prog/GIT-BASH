#!/usr/bin/env python3
import json, shutil, socket, subprocess, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
HTTP_TUNNEL = BASE_DIR / "exports" / "active_tunnel_url.txt"
SSH_TUNNEL = BASE_DIR / "exports" / "active_ssh_tunnel.txt"
TUNNEL_META = BASE_DIR / "exports" / "tunnel_meta.json"
PORT = 8438

MANAGED = [
    ("astra-edge-router", "astra_edge_router.py", 8088),
    ("mesh-3d-bus", "vdc_cockpit_hud.js", 8321),
    ("astra-tax-ledger", "astra_tax_ledger.py", 8414),
    ("astra-anycast-fabric", "astra_anycast_fabric.py", 8426),
    ("astra-dc-crypto-mesh", "astra_dc_crypto_mesh.py", 8428),
    ("astra-x402-dispatcher", "astra_x402_dispatcher.py", 8430),
    ("astra-treasury-monitor", "astra_treasury_monitor.py", 8432),
    ("astra-btc-eth", "astra_btc_eth_telemetry.py", 8434),
    ("astra-build-credits", "astra_build_credits.py", 8436),
]

STATE = {"heals": 0, "cleanups": 0, "last_check": 0, "services": {}, "free_gb": 0.0}

def port_open(p):
    try:
        with socket.create_connection(("127.0.0.1", p), timeout=0.4):
            return True
    except Exception:
        return False

def fetch_local(url):
    try:
        with urllib.request.urlopen(url, timeout=1.0) as r:
            return json.loads(r.read().decode())
    except Exception:
        return {}

def heal_once():
    _, _, free = shutil.disk_usage(Path.home())
    free_mb = free / (1024 ** 2)
    STATE["free_gb"] = round(free / (1024 ** 3), 2)

    if free_mb < 600:
        subprocess.run(["bash", str(BASE_DIR / "vdc"), "clean"], check=False)
        STATE["cleanups"] += 1

    svc_map = {}
    for pm2_name, script, port in MANAGED:
        if port_open(port):
            svc_map[f"{port}:{pm2_name}"] = "ONLINE"
        else:
            script_path = BASE_DIR / script
            if script_path.exists():
                r = subprocess.run(["pm2", "restart", pm2_name], capture_output=True)
                if r.returncode != 0:
                    runner = "node" if script.endswith(".js") else "python3"
                    subprocess.run(["pm2", "start", runner, "--name", pm2_name, "--", str(script_path)], check=False)
                STATE["heals"] += 1
            svc_map[f"{port}:{pm2_name}"] = "HEALING"

    STATE["services"] = svc_map
    STATE["last_check"] = int(time.time())

def loop():
    while True:
        heal_once()
        time.sleep(30)

def build_overview():
    online = sum(1 for v in STATE["services"].values() if v == "ONLINE")
    btc_eth = fetch_local("http://localhost:8434/api/btc-eth")
    treasury = fetch_local("http://localhost:8432/api/treasury")
    x402 = fetch_local("http://localhost:8430/api/settlements")
    tax = fetch_local("http://localhost:8414/api/tax")
    credits = fetch_local("http://localhost:8436/api/credits")
    alloc = (credits.get("allocations") or [{}])[0]

    return {
        "version": "v828-sovereign-overview",
        "timestamp": int(time.time()),
        "tunnels": {
            "http": HTTP_TUNNEL.read_text().strip() if HTTP_TUNNEL.exists() else "OFFLINE",
            "ssh": SSH_TUNNEL.read_text().strip() if SSH_TUNNEL.exists() else "OFFLINE",
            "edge_meta": json.loads(TUNNEL_META.read_text()) if TUNNEL_META.exists() else {},
        },
        "mesh": {
            "online_count": online,
            "total_count": len(MANAGED),
            "free_gb": STATE["free_gb"],
            "heals": STATE["heals"],
            "cleanups": STATE["cleanups"],
        },
        "chains": {
            "bitcoin": btc_eth.get("bitcoin", {}),
            "ethereum": btc_eth.get("ethereum", {}),
        },
        "treasury": {
            "total_usdc": treasury.get("total_usdc", 0.0),
            "wallet_count": len(treasury.get("wallets") or []),
        },
        "x402": {
            "totals": x402.get("totals", {}),
            "latest_anchor": x402.get("latest_anchor", {}),
        },
        "tax_ledger": {
            "summary": tax.get("summary", {}),
            "splits": tax.get("revenue_splits", {}),
        },
        "build_credits": {
            "vendor": alloc.get("vendor", "OpenAI OpCo, LLC"),
            "billing_cycle": alloc.get("billing_cycle", ""),
            "monthly_allocation_usd": alloc.get("monthly_allocation_usd", 20.0),
            "remaining_usd": alloc.get("remaining_usd", 20.0),
            "bound_ports": alloc.get("bound_ports", []),
        },
    }

class WatchdogHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
    def _send(self, payload):
        raw = json.dumps(payload, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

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

        if self.path in ("/", "/api/health", "/api/watchdog"):
            online = sum(1 for v in STATE["services"].values() if v == "ONLINE")
            self._send({"status": "ONLINE", "version": "v828-self-healing-watchdog", "online_count": online, "total_count": len(MANAGED), **STATE})
        elif self.path == "/api/overview":
            self._send(build_overview())
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == "__main__":
    heal_once()
    threading.Thread(target=loop, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", PORT), WatchdogHandler).serve_forever()
