#!/usr/bin/env python3
# Zero-disk RAM-only HTTP worker for aging flash devices (writes 0 bytes to storage)
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, os, socket, sys, time

sys.dont_write_bytecode = True
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8360
BOOT_TS = time.time()

class RamHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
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

        uptime = int(time.time() - BOOT_TS)
        if self.path.startswith("/api"):
            raw = json.dumps({"mode": "ZERO_DISK_RAM_ONLY", "port": PORT, "uptime_s": uptime, "host": socket.gethostname()}).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(raw); return
        html = f'<!doctype html><html><body style="background:#020617;color:#4ade80;font-family:monospace;padding:16px"><h3>ASTRA RAM-ONLY WORKER :{PORT}</h3><p>Disk Writes: <b>0 BYTES (FLASH-PROTECTED)</b> | Uptime: <b>{uptime}s</b></p></body></html>'.encode()
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers(); self.wfile.write(html)

ThreadingHTTPServer(("0.0.0.0", PORT), RamHandler).serve_forever()
