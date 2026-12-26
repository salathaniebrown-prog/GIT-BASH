from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, os, time

SITE = os.environ.get("DC_SITE", "DC-ALPHA-GREENSBORO")
PORT = int(os.environ.get("DC_PORT", "8411"))
RACK_OFFSET = int(os.environ.get("RACK_OFFSET", "1"))

class TwinHandler(BaseHTTPRequestHandler):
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

        racks = [{"rack": f"RACK-{RACK_OFFSET + i:02d}", "kw": 16.5, "temp_c": 22.4, "dwdm": "400G-ZR+"} for i in range(32)]
        body = json.dumps({"site": SITE, "port": PORT, "rack_count": 32, "ts": time.strftime("%H:%M:%S"), "racks": racks}, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), TwinHandler).serve_forever()
