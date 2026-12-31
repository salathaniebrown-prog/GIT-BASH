import os, json, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

OUT_DIR = os.path.expanduser("~/projects/GIT-BASH/templates")
os.makedirs(OUT_DIR, exist_ok=True)
KEY = os.environ.get("GEMINI_API_KEY", "")

TEMPLATES = {
    "microservice": "Build a single-file Python HTTP microservice on localhost with SQLite WAL persistence and JSON health route.",
    "hud_module": "Build a compact vanilla JS 3D WebGL HUD overlay using Array.of() and localhost fetch polling.",
    "agent_worker": "Build an autonomous Python background loop that polls localhost endpoints and logs state to NDJSON."
}

def gen_code(kind, spec):
    prompt = f"{TEMPLATES.get(kind, TEMPLATES['microservice'])}\nSpec: {spec}\nOutput raw code only, no markdown fences."
    if not KEY:
        return f"# Offline Template: {kind}\n# Spec: {spec}\nimport json\nprint(json.dumps({{'status': 'ready', 'template': '{kind}'}}))\n"
    url = f"https://googleapis.com{KEY}"
    req = urllib.request.Request(url, data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode())["candidates"][0]["content"]["parts"][0]["text"]

class ForgeHandler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, obj):
        self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers()
        self.wfile.write(json.dumps(obj).encode())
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

        if self.path == "/api/templates/list":
            self._send(200, {"port": 8370, "presets": list(TEMPLATES.keys()), "saved": os.listdir(OUT_DIR)})
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        kind = body.get("kind", "microservice")
        name = body.get("name", f"astra_{kind}.py")
        code = gen_code(kind, body.get("spec", "Astra telemetry node"))
        path = os.path.join(OUT_DIR, os.path.basename(name))
        with open(path, "w") as f: f.write(code)
        self._send(200, {"saved": path, "bytes": len(code), "preview": code[:180]})

if __name__ == "__main__":
    HTTPServer(("localhost", 8370), ForgeHandler).serve_forever()
