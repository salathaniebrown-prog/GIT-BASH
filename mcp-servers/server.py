#!/usr/bin/env python3
import argparse, json, os, signal, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from vm_index import WRITE_Q, db_worker, index_all
from vm_exec import run_module
from vm_telemetry import get_live_snapshot

UI_FILE = Path(__file__).parent / "vm_ui.html"

class VMHandler(BaseHTTPRequestHandler):
    def _json(self, code, data):
        b = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        p = self.server.server_address[1]
        if self.path == "/healthz":
            projs, mods = index_all()
            self._json(200, {"status": "ok", "pid": os.getpid(), "port": p, "projects": len(projs), "modules": len(mods)})
        elif self.path == "/api/inventory":
            projs, mods = index_all()
            self._json(200, {"pid": os.getpid(), "port": p, "projects": projs, "modules": mods})
        elif self.path == "/api/telemetry":
            self._json(200, get_live_snapshot())
        else:
            WRITE_Q.put((time.time(), p, "view", self.path))
            html = UI_FILE.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            self.wfile.write(html)

    def do_POST(self):
        p = self.server.server_address[1]
        n = int(self.headers.get("Content-Length", 0))
        req = json.loads(self.rfile.read(n).decode("utf-8") or "{}")
        m = req.get("method", "unknown")
        params = req.get("params", {})
        res = run_module(params.get("target", "")) if m == "vm.exec" else {"ok": True, "mounted": params.get("target", "")}
        res.update({"method": m, "port": p, "pid": os.getpid()})
        WRITE_Q.put((time.time(), p, m, json.dumps(res)[:256]))
        self._json(200, {"jsonrpc": "2.0", "id": req.get("id", 1), "result": res})

    def log_message(self, *_):
        pass

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="localhost")
    ap.add_argument("--ports", default="8311,8355,8088,8501")
    args = ap.parse_args()
    if hasattr(signal, "SIGHUP"):
        signal.signal(signal.SIGHUP, lambda *_: None)
    threading.Thread(target=db_worker, daemon=True).start()
    ports = [int(x) for x in args.ports.split(",") if x.strip()]
    for pt in ports[1:]:
        threading.Thread(target=lambda port=pt: ThreadingHTTPServer((args.host, port), VMHandler).serve_forever(), daemon=True).start()
    ThreadingHTTPServer((args.host, ports[0]), VMHandler).serve_forever()

if __name__ == "__main__":
    main()
