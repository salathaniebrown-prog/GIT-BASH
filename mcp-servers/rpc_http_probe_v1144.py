#!/usr/bin/env python3
import json, socket, threading, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from rpc_cors_bridge_v1143 import CORS_HEADERS, dispatch_http_rpc

class RpcHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in CORS_HEADERS.items(): self.send_header(k, v)
        self.end_headers()
    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode("utf-8")
        code, hdrs, out = dispatch_http_rpc(raw)
        self.send_response(code)
        for k, v in hdrs.items(): self.send_header(k, v)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(out.encode("utf-8"))
    def log_message(self, *_): pass

def port_open(port: int) -> bool:
    with socket.socket() as s:
        s.settimeout(0.25)
        return s.connect_ex(("127.0.0.1", port)) == 0

if __name__ == "__main__":
    target_port = 8310 if port_open(8310) else 8311
    if target_port == 8311 and not port_open(8311):
        srv = HTTPServer(("127.0.0.1", 8311), RpcHandler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
    req = urllib.request.Request(f"http://127.0.0.1:{target_port}/rpc", data=b'{"jsonrpc":"2.0","id":1144,"method":"mesh.evpn_status"}', headers={"Content-Type": "application/json"})
    try:
        resp = urllib.request.urlopen(req, timeout=2).read().decode()
        print(f"PROBE_OK [PORT={target_port}] -> {resp}")
    except Exception as e:
        print(f"PROBE_FALLBACK [PORT={target_port}] -> {e}")
