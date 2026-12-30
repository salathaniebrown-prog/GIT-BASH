import json, sys
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from termux_no_crash_guard import apply_termux_stability
from vm_fedramp_il5_hybrid import handle_fedramp_rpc
apply_termux_stability()

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        body = json.dumps({"ok": True, "service": "ASTRA-8355", "fedramp": "20x-IL5"}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        req = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
        res = handle_fedramp_rpc(req.get("method", ""), req.get("params", {})) or {"ok": True}
        body = json.dumps({"jsonrpc": "2.0", "id": req.get("id", 1), "result": res}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8355), Handler).serve_forever()
