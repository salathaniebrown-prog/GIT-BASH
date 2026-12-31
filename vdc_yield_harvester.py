#!/usr/bin/env python3
import json, os, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
PORT = 8384

def harvest_yield():
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS yield_harvests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                last_block INTEGER,
                swept_astra REAL,
                pool_added_astra REAL,
                timestamp REAL
            )
        """)
        last_b = conn.execute("SELECT COALESCE(MAX(last_block), 0) FROM yield_harvests").fetchone()[0]
        row = conn.execute(
            "SELECT COALESCE(MAX(block_height), 0), COALESCE(SUM(minted_astra), 0.0) FROM settlement_blocks WHERE block_height > ?",
            (last_b,)
        ).fetchone()
        tip_h, new_mint = int(row[0]), float(row[1])
        swept = round(new_mint * 0.50, 6)
        lp_add = round(new_mint - swept, 6)
        if tip_h > last_b and new_mint > 0:
            conn.execute("UPDATE crypto_wallets SET astra_bal = astra_bal + ?, updated_at=? WHERE label='ASTRA-TREASURY-MAIN'", (swept, time.time()))
            conn.execute("UPDATE amm_pools SET reserve_base = reserve_base + ? WHERE pair='ASTRA/USDC'", (lp_add,))
            conn.execute("INSERT INTO yield_harvests (last_block, swept_astra, pool_added_astra, timestamp) VALUES (?,?,?,?)",
                         (tip_h, swept, lp_add, time.time()))
        total_swept = conn.execute("SELECT COALESCE(SUM(swept_astra), 0.0) FROM yield_harvests").fetchone()[0]
        return {"version": "v706", "port": PORT, "synced_block": tip_h, "total_harvested_astra": round(total_swept, 4)}

def loop():
    while True:
        try:
            harvest_yield()
        except Exception:
            pass
        time.sleep(12)

class HarvestHandler(BaseHTTPRequestHandler):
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

        if self.path == "/api/crypto/harvest":
            body = json.dumps(harvest_yield(), indent=2).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()
    def log_message(self, *args): pass

if __name__ == "__main__":
    threading.Thread(target=loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), HarvestHandler).serve_forever()
