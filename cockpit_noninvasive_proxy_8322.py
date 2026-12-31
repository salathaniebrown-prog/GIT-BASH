import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

UPSTREAM_3D = "http://localhost:8321"
UPSTREAM_GW = "http://localhost:8080"
BODY_END = (chr(60) + "/body" + chr(62)).encode()
INJECT_TAG = (chr(60) + 'script src="/v840_dma_fabric_overlay.js"' + chr(62) + chr(60) + "/script" + chr(62) + "\n" + chr(60) + "/body" + chr(62)).encode()

class ProxyHandler(BaseHTTPRequestHandler):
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

        path_only = self.path.split("?")[0]

        if path_only == "/v840_dma_fabric_overlay.js":
            js = Path("v840_dma_fabric_overlay.js").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(js)))
            self.end_headers()
            self.wfile.write(js)
            return

        target_base = UPSTREAM_GW if (path_only.startswith("/api/") or path_only in ("/health", "/status")) else UPSTREAM_3D

        try:
            with urllib.request.urlopen(target_base + self.path, timeout=4.0) as resp:
                ctype = resp.headers.get("Content-Type", "text/html")
                raw = resp.read()
                if target_base == UPSTREAM_3D and "text/html" in ctype and BODY_END in raw:
                    raw = raw.replace(BODY_END, INJECT_TAG, 1)
                self.send_response(resp.status)
                self.send_header("Content-Type", ctype)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
        except Exception as e:
            msg = f"Proxy upstream error ({target_base}): {e}".encode()
            self.send_response(502)
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    HTTPServer(("0.0.0.0", 8322), ProxyHandler).serve_forever()
