#!/usr/bin/env python3
import json, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
PORT = 8434

ETH_RPC = "https://publicnode.com"
EVM_WALLETS = {
    "PRIMARY_OWNER_COINBASE_EVM": "0x38435Eb469549166185b266c25c0391C650f0006",
    "COINBASE_CDP_BASE_VAULT": "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5",
    "COMMAND_WALLET_BASE_LEGACY": "0x645ef94c764757b1f8b8e65838f34ffffa21b361",
}

def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "ASTRA-VDC/824"})
    with urllib.request.urlopen(req, timeout=5.0) as r:
        return json.loads(r.read().decode())

def eth_rpc(method, params):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(ETH_RPC, data=body, headers={"Content-Type": "application/json", "User-Agent": "ASTRA-VDC/824"}, method="POST")
    with urllib.request.urlopen(req, timeout=5.0) as r:
        return json.loads(r.read().decode()).get("result")

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS btc_eth_telemetry (
            snap_id INTEGER PRIMARY KEY AUTOINCREMENT,
            btc_usd REAL, btc_height INTEGER, btc_fast_sat_vb INTEGER,
            eth_usd REAL, eth_height INTEGER, eth_gas_gwei REAL,
            eth_total_bal REAL, polled_at INTEGER)""")

def poll_once():
    now = int(time.time())
    try:
        btc_usd = float(get_json("https://coinbase.com")["data"]["amount"])
    except Exception:
        btc_usd = 0.0
    try:
        eth_usd = float(get_json("https://coinbase.com")["data"]["amount"])
    except Exception:
        eth_usd = 0.0
    try:
        req_h = urllib.request.Request("https://mempool.space", headers={"User-Agent": "ASTRA-VDC/824"})
        btc_height = int(urllib.request.urlopen(req_h, timeout=5.0).read().decode().strip())
        fees = get_json("https://mempool.space")
        btc_fee = int(fees.get("fastestFee", 0))
    except Exception:
        btc_height, btc_fee = 0, 0
    try:
        eth_height = int(eth_rpc("eth_blockNumber", []) or "0x0", 16)
        gas_wei = int(eth_rpc("eth_gasPrice", []) or "0x0", 16)
        eth_gwei = round(gas_wei / 1e9, 2)
        eth_bal = 0.0
        for addr in EVM_WALLETS.values():
            hx = eth_rpc("eth_getBalance", [addr, "latest"]) or "0x0"
            eth_bal += int(hx, 16) / 1e18
        eth_bal = round(eth_bal, 6)
    except Exception:
        eth_height, eth_gwei, eth_bal = 0, 0.0, 0.0

    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute(
            """INSERT INTO btc_eth_telemetry
               (btc_usd, btc_height, btc_fast_sat_vb, eth_usd, eth_height, eth_gas_gwei, eth_total_bal, polled_at)
               VALUES (?,?,?,?,?,?,?,?)""",
            (btc_usd, btc_height, btc_fee, eth_usd, eth_height, eth_gwei, eth_bal, now),
        )

def bg_loop():
    while True:
        poll_once()
        time.sleep(30)

class ChainHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): return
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

        if self.path in ("/", "/api/health", "/api/btc-eth"):
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                row = conn.execute(
                    "SELECT btc_usd, btc_height, btc_fast_sat_vb, eth_usd, eth_height, eth_gas_gwei, eth_total_bal, polled_at "
                    "FROM btc_eth_telemetry ORDER BY snap_id DESC LIMIT 1"
                ).fetchone()
            r = row or (0.0, 0, 0, 0.0, 0, 0.0, 0.0, int(time.time()))
            payload = {
                "status": "ONLINE",
                "version": "v824-btc-eth-live",
                "bitcoin": {"usd": r[0], "block_height": r[1], "fastest_fee_sat_vb": r[2]},
                "ethereum": {"usd": r[3], "block_height": r[4], "gas_gwei": r[5], "owner_eth_total": r[6]},
                "wallets": EVM_WALLETS,
                "polled_at": r[7],
            }
            raw = json.dumps(payload, indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == "__main__":
    init_db()
    poll_once()
    threading.Thread(target=bg_loop, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", PORT), ChainHandler).serve_forever()
