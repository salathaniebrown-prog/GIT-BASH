import os, sys, json, time, socket, threading
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

sys.path.insert(0, os.path.expanduser("~/projects/GIT-BASH"))

PORTS = {
    8090: "ASTRA-SINGLE-PROCESS-NOC",
    8321: "SPATIAL-3D-COCKPIT-MESH",
    8330: "CORE-177B-WATCHDOG",
    8345: "DC-BETA-PIEDMONT-TWIN",
    8364: "DISCOVERY-MESH-SELF-HEALER",
}

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

class DatacenterTwinHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def _send_json(self, code, obj):
        body = json.dumps(obj, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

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
        port = self.server.server_address[1]
        role = PORTS.get(port, "DC-NODE")

        if self.path.startswith("/api/v1163/nasa_compute"):
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            self._send_json(200, get_nasa_compute_telemetry())
            return

        if self.path.startswith("/api/v1163/athena_audit"):
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            self._send_json(200, get_athena_wal_audit(12))
            return

        # Default Physical Hardware Twin Telemetry for every bound port
        self._send_json(200, {
            "status": "ONLINE",
            "port": port,
            "role": role,
            "hardware_twin": {
                "racks": 64,
                "gpus": "1024x H100 SXM5",
                "storage_pb": 48.0,
                "dwdm_tbps": 3.2,
                "generators": "20x Diesel (90s cutover)",
                "rad750_flight_core": "200MHz EDAC LOCKED",
                "sbc2_kioxia_pool": "130.56 TB NVMe/SAS",
                "athena_msf": "1024->1536 Turin Nodes",
            },
            "ts": time.time(),
        })

def is_port_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0

def start_port(port, role):
    if is_port_open(port):
        print(f"[SKIP] :{port} ({role}) already bound and responding.")
        return
    try:
        srv = ThreadedHTTPServer(("0.0.0.0", port), DatacenterTwinHandler)
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        print(f"[OPEN] :{port} -> {role} bound on 0.0.0.0")
    except Exception as e:
        print(f"[ERR ] :{port} -> {e}")

if __name__ == "__main__":
    for p, r in PORTS.items():
        start_port(p, r)
    while True:
        time.sleep(15)
        for p, r in PORTS.items():
            if not is_port_open(p):
                start_port(p, r)
