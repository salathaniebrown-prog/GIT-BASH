#!/usr/bin/env python3
import json, sqlite3, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE_DIR / "astra_datalab.db"
PORT = 8432

BASE_RPC = "https://base.org"
SOLANA_RPC = "https://solana.com"
BASE_USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"
SOLANA_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"

WALLETS = [
    ("PRIMARY_OWNER_COINBASE_EVM", "BASE", "0x38435Eb469549166185b266c25c0391C650f0006"),
    ("COINBASE_CDP_BASE_VAULT", "BASE", "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"),
    ("COMMAND_WALLET_BASE_LEGACY", "BASE", "0x645ef94c764757b1f8b8e65838f34ffffa21b361"),
    ("SOLANA_OWNER", "SOLANA", "BHyQz48vZemKNxUGjYDXE2B6nY2bg5vpeY6QEiX5DsBf"),
]

def rpc(url, method, params):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=4.0) as r:
        return json.loads(r.read().decode()).get("result")

def fetch_base_balances(addr):
    eth_hex = rpc(BASE_RPC, "eth_getBalance", [addr, "latest"]) or "0x0"
    eth = int(eth_hex, 16) / 1e18
    call_data = "0x70a08231" + addr.lower().replace("0x", "").rjust(64, "0")
    usdc_hex = rpc(BASE_RPC, "eth_call", [{"to": BASE_USDC, "data": call_data}, "latest"]) or "0x0"
    usdc = int(usdc_hex, 16) / 1e6
    return round(eth, 6), round(usdc, 6)

def fetch_solana_balances(addr):
    lamports = (rpc(SOLANA_RPC, "getBalance", [addr]) or {}).get("value", 0)
    sol = lamports / 1e9
    tok = rpc(SOLANA_RPC, "getTokenAccountsByOwner", [addr, {"mint": SOLANA_USDC}, {"encoding": "jsonParsed"}]) or {}
    usdc = sum(
        float(acc["account"]["data"]["parsed"]["info"]["tokenAmount"].get("uiAmount") or 0.0)
        for acc in tok.get("value", [])
    )
    return round(sol, 6), round(usdc, 6)

def init_db():
    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""CREATE TABLE IF NOT EXISTS treasury_snapshots (
            snap_id INTEGER PRIMARY KEY AUTOINCREMENT,
            label TEXT, chain TEXT, address TEXT,
            native_bal REAL, usdc_bal REAL, status TEXT, polled_at INTEGER)""")

def poll_once():
    now = int(time.time())
    rows = []
    for label, chain, addr in WALLETS:
        try:
            if chain == "BASE":
                nat, usdc = fetch_base_balances(addr)
            else:
                nat, usdc = fetch_solana_balances(addr)
            stat = "OK"
        except Exception as e:
            nat, usdc, stat = 0.0, 0.0, f"ERR:{type(e).__name__}"
        rows.append((label, chain, addr, nat, usdc, stat, now))

    with sqlite3.connect(DB_PATH, timeout=10) as conn:
        conn.executemany(
            "INSERT INTO treasury_snapshots (label, chain, address, native_bal, usdc_bal, status, polled_at) VALUES (?,?,?,?,?,?,?)",
            rows,
        )

    tot_usdc = round(sum(r[4] for r in rows), 6)
    try:
        payload = json.dumps({"source": "TREASURY_SWEEP_MONITOR", "total_usdc": tot_usdc, "wallets": len(rows), "ts": now}).encode()
        req = urllib.request.Request("http://127.0.0", data=payload, headers={"Content-Type": "application/json"}, method="POST")
        urllib.request.urlopen(req, timeout=1.0).close()
    except Exception:
        pass

def bg_loop():
    while True:
        poll_once()
        time.sleep(60)

class TreasuryHandler(BaseHTTPRequestHandler):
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

        if self.path in ("/", "/api/health", "/api/treasury"):
            with sqlite3.connect(DB_PATH, timeout=10) as conn:
                latest = conn.execute("""
                    SELECT label, chain, address, native_bal, usdc_bal, status, polled_at
                    FROM treasury_snapshots
                    WHERE snap_id IN (SELECT MAX(snap_id) FROM treasury_snapshots GROUP BY label)
                """).fetchall()
            tot_usdc = round(sum(r[4] for r in latest), 6)
            data = {
                "status": "ONLINE",
                "version": "v818-treasury-monitor",
                "mode": "READ_ONLY_RPC_SWEEP",
                "total_usdc": tot_usdc,
                "wallets": [
                    {"label": r[0], "chain": r[1], "address": r[2], "native": r[3], "usdc": r[4], "status": r[5], "polled_at": r[6]}
                    for r in latest
                ],
            }
            raw = json.dumps(data, indent=2).encode()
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
    ThreadingHTTPServer(("0.0.0.0", PORT), TreasuryHandler).serve_forever()
