import os, json, subprocess, urllib.request
from http.server import HTTPServer, BaseHTTPRequestHandler

REMOTE = os.getenv("REMOTE_GPU_HOST", "")

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n)
        if REMOTE:
            try:
                req = urllib.request.Request(f"http://{REMOTE}:8085{self.path}", data=raw, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    out = r.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(out)
                return
            except Exception:
                pass
        data = json.loads(raw.decode() or "{}")
        msg = str(data).lower()
        cmd = "ss -tulpn 2>/dev/null || netstat -tuln" if "port" in msg else "uptime && free -m"
        res = {"choices": [{"message": {"content": cmd}}]}
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(res).encode())
    def log_message(self, *a): pass

if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8085), H).serve_forever()
