#!/usr/bin/env python3
import argparse, json, os, signal, sqlite3, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from rpc_cors_bridge_v1143 import CORS_HEADERS, dispatch_http_rpc
from prom_metrics_v1140 import render_prometheus_metrics
from rpc_http_probe_v1144 import CONSOLE_HTML

DB_PATH = BASE_DIR.parent / "astra_datalab.db"

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    allow_reuse_address = True
    daemon_threads = True

class DatacenterBackendHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/healthz"):
            body = json.dumps({"status": "OK", "pid": os.getpid(), "ts": int(time.time()), "db": DB_PATH.exists()})
            ctype = "application/json"
        elif self.path.startswith("/metrics"):
            body = render_prometheus_metrics()
            ctype = "text/plain; charset=utf-8"
        else:
            body = CONSOLE_HTML
            ctype = "text/html; charset=utf-8"
        self.send_response(200)
        self._send_cors()
        self.send_header("Content-Type", ctype)
        self.end_headers()
        self.wfile.write(body.encode("utf-8"))

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length).decode("utf-8")
        code, hdrs, out = dispatch_http_rpc(raw)
        self.send_response(code)
        for k, v in hdrs.items():
            self.send_header(k, v)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(out.encode("utf-8"))

    def log_message(self, *_):
        pass

def main():
    parser = argparse.ArgumentParser(description="ASTRA Datacenter Backend Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.environ.get("ASTRA_PORT", 8355)))
    args = parser.parse_args()

    if hasattr(signal, "SIGHUP"):
        signal.signal(signal.SIGHUP, lambda *_: None)

    if DB_PATH.exists():
        with sqlite3.connect(str(DB_PATH), timeout=15.0) as conn:
            conn.execute("PRAGMA busy_timeout=15000;")
            conn.execute("PRAGMA journal_mode=WAL;")

    srv = ThreadedHTTPServer((args.host, args.port), DatacenterBackendHandler)
    print(f"ASTRA_DC_BACKEND_READY | HOST={args.host} | PORT={args.port} | PID={os.getpid()}", flush=True)
    srv.serve_forever()

if __name__ == "__main__":
    main()
