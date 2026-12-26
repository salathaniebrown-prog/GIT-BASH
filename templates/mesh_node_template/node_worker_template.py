from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, time, hashlib, os

PORT = int(os.environ.get("NODE_PORT", "8410"))
NODE_NAME = os.environ.get("NODE_NAME", "ASTRA-CUSTOM-NODE")

class NodeHandler(BaseHTTPRequestHandler):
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

        payload = {
            "node": NODE_NAME, "port": PORT, "status": "SUCCEEDING",
            "merkle": hashlib.sha256(f"{NODE_NAME}:{time.time()}".encode()).hexdigest(),
            "ts": time.strftime("%H:%M:%S")
        }
        body = json.dumps(payload, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), NodeHandler).serve_forever()
