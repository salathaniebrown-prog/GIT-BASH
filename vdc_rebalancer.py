#!/usr/bin/env python3
import json, os, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
PORT = 8380

def rebalance_zones():
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS liquidity_rebalances (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                from_zone TEXT,
                to_zone TEXT,
                moved_astra REAL,
                timestamp REAL
            )
        """)
        alpha = conn.execute("SELECT COALESCE(SUM(staked_astra), 0) FROM vdc_tenants WHERE dc_zone LIKE '%ALPHA%' AND status='ACTIVE'").fetchone()[0]
        beta = conn.execute("SELECT COALESCE(SUM(staked_astra), 0) FROM vdc_tenants WHERE dc_zone LIKE '%BETA%' AND status='ACTIVE'").fetchone()[0]
        total = alpha + beta
        moved = 0.0
        direction = "BALANCED"
        if total > 0 and abs(alpha - beta) / total > 0.15:
            diff = round(abs(alpha - beta) / 2.0, 2)
            if alpha > beta:
                src, dst, direction = "DC-ALPHA-GREENSBORO", "DC-BETA-PIEDMONT", "ALPHA->BETA"
            else:
                src, dst, direction = "DC-BETA-PIEDMONT", "DC-ALPHA-GREENSBORO", "BETA->ALPHA"
            src_row = conn.execute("SELECT tenant_id FROM vdc_tenants WHERE dc_zone=? AND status='ACTIVE' LIMIT 1", (src,)).fetchone()
            dst_row = conn.execute("SELECT tenant_id FROM vdc_tenants WHERE dc_zone=? AND status='ACTIVE' LIMIT 1", (dst,)).fetchone()
            if src_row and dst_row:
                conn.execute("UPDATE vdc_tenants SET staked_astra = staked_astra - ?, updated_at=? WHERE tenant_id=?", (diff, time.time(), src_row[0]))
                conn.execute("UPDATE vdc_tenants SET staked_astra = staked_astra + ?, updated_at=? WHERE tenant_id=?", (diff, time.time(), dst_row[0]))
                conn.execute("INSERT INTO liquidity_rebalances (from_zone, to_zone, moved_astra, timestamp) VALUES (?,?,?,?)", (src, dst, diff, time.time()))
                moved = diff
        return {"version": "v704", "alpha_astra": alpha, "beta_astra": beta, "action": direction, "moved_astra": moved}

def loop():
    while True:
        rebalance_zones()
        time.sleep(10)

class RebalanceHandler(BaseHTTPRequestHandler):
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

        if self.path == "/api/vdc/rebalance":
            body = json.dumps(rebalance_zones(), indent=2).encode()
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
    ThreadingHTTPServer(("127.0.0.1", PORT), RebalanceHandler).serve_forever()
