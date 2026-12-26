from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, os, time, hashlib

SERVICE = os.environ.get("API_NAME", "ASTRA-API-SERVICE")
PORT = int(os.environ.get("API_PORT", "8412"))

class ApiHandler(BaseHTTPRequestHandler):
    def _json(self, code, obj):
        body = json.dumps(obj, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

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

        self._json(200, {"service": SERVICE, "port": PORT, "path": self.path, "status": "ONLINE", "ts": time.strftime("%H:%M:%S")})

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n)
        digest = hashlib.sha256(raw).hexdigest()
        self._json(200, {"service": SERVICE, "accepted": True, "sha256": digest, "bytes": len(raw)})

    def log_message(self, *a): pass

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), ApiHandler).serve_forever()
