#!/usr/bin/env python3
import json, shutil, socket, time, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path.home() / "projects" / "GIT-BASH"
HTTP_TUNNEL = BASE_DIR / "exports" / "active_tunnel_url.txt"
SSH_TUNNEL = BASE_DIR / "exports" / "active_ssh_tunnel.txt"

SERVICES = [
    ("edge-router", 8088),
    ("hud-3d", 8321),
    ("tax-ledger", 8414),
    ("anycast-kvm", 8426),
    ("dc-crypto", 8428),
    ("x402-dispatch", 8430),
    ("treasury", 8432),
]

ROUTES = {
    "/anycast": "http://127.0.0.1:8426",
    "/dc-crypto": "http://127.0.0.1:8428",
    "/x402": "http://127.0.0.1:8430",
    "/treasury": "http://127.0.0.1:8432",
    "/tax": "http://127.0.0.1:8414",
    "/overview": "http://127.0.0",
    "/tunnels": "http://127.0.0",
}
DEFAULT_TARGET = "http://127.0.0.1:8321"

def port_up(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.35):
            return True
    except Exception:
        return False

def status_payload():
    total, used, free = shutil.disk_usage(Path.home())
    svc_map = {name: ("ONLINE" if port_up(p) else "STANDBY") for name, p in SERVICES}
    online = sum(1 for v in svc_map.values() if v == "ONLINE")
    return {
        "version": "v821-unified-status",
        "timestamp": int(time.time()),
        "tunnels": {
            "http": HTTP_TUNNEL.read_text().strip() if HTTP_TUNNEL.exists() else "OFFLINE",
            "ssh": SSH_TUNNEL.read_text().strip() if SSH_TUNNEL.exists() else "OFFLINE",
        },
        "storage": {
            "free_gb": round(free / (1024 ** 3), 2),
            "total_gb": round(total / (1024 ** 3), 2),
            "used_pct": round((used / total) * 100, 1),
        },
        "summary": {"online": online, "total": len(SERVICES)},
        "services": svc_map,
    }

class EdgeProxy(BaseHTTPRequestHandler):
    def log_message(self, *a): return

    def _proxy(self):
        if self.path in ("/status", "/api/status"):
            raw = json.dumps(status_payload(), indent=2).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        base = DEFAULT_TARGET
        subpath = self.path
        for prefix, target in ROUTES.items():
            if self.path == prefix or self.path.startswith(prefix + "/"):
                base = target
                subpath = ("" if target.endswith(("/overview", "/tunnels")) else (self.path[len(prefix):] or "/"))
                break
        ln = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(ln) if ln > 0 else None
        hdrs = {k: v for k, v in self.headers.items() if k.lower() not in ("host", "content-length")}
        req = urllib.request.Request(base + subpath, data=body, headers=hdrs, method=self.command)
        try:
            with urllib.request.urlopen(req, timeout=5.0) as r:
                raw = r.read()
                self.send_response(r.status)
                for k, v in r.headers.items():
                    if k.lower() not in ("transfer-encoding", "content-length"):
                        self.send_header(k, v)
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
        except urllib.error.HTTPError as e:
            raw = e.read()
            self.send_response(e.code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
        except Exception as e:
            msg = f'{{"error":"upstream_offline","detail":"{type(e).__name__}"}}'.encode()
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)

    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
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
            self._proxy()
    def do_POST(self): self._proxy()
    def do_OPTIONS(self): self._proxy()

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8088), EdgeProxy).serve_forever()
