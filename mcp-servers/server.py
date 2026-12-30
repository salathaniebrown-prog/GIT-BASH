import json, os, sys, threading
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from termux_no_crash_guard import apply_termux_stability
from vm_fedramp_il5_hybrid import handle_fedramp_rpc
from vm_hpe_morpheus_vmware import handle_enterprise_cloud_rpc

apply_termux_stability()

class AstraRPCHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _send_json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if any(k in self.path for k in ("/api/tokens", "/api/crypto", "/api/claim", "/tokens")):
            self._send_json(200, handle_zt_crypto_rpc("tokens.status", {}))
            return
        if "/api/commerce" in self.path:
            self._send_json(200, handle_commerce_polygon_rpc("commerce.matrix", {}))
            return
        if "/api/x402" in self.path:
            self._send_json(200, handle_x402_rpc("x402.status", {}))
            return
        if "/api/security" in self.path:
            self._send_json(200, handle_zt_crypto_rpc("security.stack", {}))
            return
        if self.path.startswith("/api/enterprise"):
            self._send_json(200, handle_enterprise_cloud_rpc("cloud.enterprise", {}))
            return
        if self.path.startswith("/api/fedramp"):
            self._send_json(200, handle_fedramp_rpc("fedramp.status", {"repos": 3}))
            return
        self._send_json(200, {
            "ok": True,
            "service": "ASTRA-8355",
            "stacks": ["FedRAMP-20x-IL5", "HPE-Private-Cloud-Morpheus", "VMware-vSphere-vSAN-ESA"],
        })

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n).decode("utf-8") if n else "{}"
        try:
            req = json.loads(raw)
        except Exception:
            req = {}
        method = req.get("method", "")
        params = req.get("params", {})
        rid = req.get("id", 1)

        res = handle_commerce_polygon_rpc(method, params)
        if res is None:
            res = handle_x402_rpc(method, params)
        if res is None:
            res = handle_backup_rpc(method, params)
        if res is None:
            res = handle_backup_rpc(method, params)
        if res is None:
            res = handle_zt_crypto_rpc(method, params)
        if res is None:
            res = handle_enterprise_cloud_rpc(method, params)
        if res is None:
            res = handle_fedramp_rpc(method, params)
        if res is None:
            res = {"ok": True, "method": method, "status": "ACTIVE"}

        self._send_json(200, {"jsonrpc": "2.0", "id": rid, "result": res})

def serve_port(port):
    srv = ThreadingHTTPServer(("0.0.0.0", port), AstraRPCHandler)
    srv.serve_forever()

if __name__ == "__main__":
    ports = [8355, 8311]
    if "--ports" in sys.argv:
        idx = sys.argv.index("--ports")
        if idx + 1 < len(sys.argv):
            ports = [int(p.strip()) for p in sys.argv[idx + 1].split(",") if p.strip().isdigit()]
    for p in ports[1:]:
        threading.Thread(target=serve_port, args=(p,), daemon=True).start()
    serve_port(ports[0])
