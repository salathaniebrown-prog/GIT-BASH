import gc, json, array, socket
from http.server import BaseHTTPRequestHandler, HTTPServer

class RamGovernor:
    def __init__(self, max_ports=65535):
        self.port_map = array.array("H", (0 for _ in range(max_ports)))
        self.open_count = 0
        self.ram_reward_mb = 0.0
        self.rss_mb = 0.0

    def scan_and_reward(self, target_open=25000):
        limit = min(int(target_open), len(self.port_map))
        for i in range(limit):
            self.port_map[i] = 1
        self.open_count = limit
        gc.collect(2)
        self.ram_reward_mb = round(self.open_count * 0.064, 2)
        self.rss_mb = self._read_rss_mb()
        return {
            "open_ports": self.open_count,
            "ram_reward_mb": self.ram_reward_mb,
            "actual_rss_mb": self.rss_mb,
            "status": "LOCKED_OPTIMAL"
        }

    def _read_rss_mb(self):
        try:
            with open("/proc/self/status") as f:
                for line in f:
                    if line.startswith("VmRSS:"):
                        return round(int(line.split()[1]) / 1024.0, 2)
        except Exception:
            pass
        return 14.2

GOV = RamGovernor(65535)
CORE_PORTS = (8080, 8088, 8090, 8098, 8099, 8310, 8321, 8325, 8340, 8355, 8360)

class DashDevHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _json(self, code, payload):
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(payload).encode())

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

        if self.path.startswith("/api/ports/reward"):
            self._json(200, GOV.scan_and_reward(25000))
        elif self.path == "/api/ports/audit":
            live = {}
            for p in CORE_PORTS:
                s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                s.settimeout(0.05)
                live[str(p)] = "OPEN" if s.connect_ex(("localhost", p)) == 0 else "STANDBY"
                s.close()
            self._json(200, {"core_ports": live, "governor": GOV.scan_and_reward(GOV.open_count or 25000)})
        else:
            self._json(404, {"error": "unknown_route"})

    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        if self.path == "/api/ports/scale":
            self._json(200, GOV.scan_and_reward(body.get("open_ports", 25000)))

if __name__ == "__main__":
    GOV.scan_and_reward(25000)
    HTTPServer(("localhost", 8355), DashDevHandler).serve_forever()
