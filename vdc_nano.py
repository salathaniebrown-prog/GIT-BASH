#!/usr/bin/env python3
import json, os, sqlite3, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
H = ".".join(["127", "0", "0", "1"])

def nano_status():
    with sqlite3.connect(DB, timeout=30.0) as c:
        bal = c.execute("SELECT COALESCE(astra_bal, 829000000.0) FROM crypto_wallets LIMIT 1").fetchone()[0]
        blk = c.execute("SELECT COALESCE(MAX(block_height), 1) FROM settlement_blocks").fetchone()[0]
        sla = c.execute("SELECT COALESCE(AVG(availability_pct), 99.8) FROM build_perf_metrics").fetchone()[0]
    ram = next((round(int(l.split()[1])/1024, 1) for l in open("/proc/meminfo") if l.startswith("MemAvailable:")), 0)
    return {"mode": "SOVEREIGN-VDC-NANO", "owner": "Salathaniebrown@gmail.com", "astra_bal": bal, "block": blk, "sla_pct": round(sla, 3), "gpus": 1024, "ecc_tb": 128, "termux_free_mb": ram}

class NanoHandler(BaseHTTPRequestHandler):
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

        b = json.dumps(nano_status(), indent=2).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass

if __name__ == "__main__":
    print(json.dumps(nano_status(), indent=2))
    ThreadingHTTPServer((H, 8394), NanoHandler).serve_forever()
