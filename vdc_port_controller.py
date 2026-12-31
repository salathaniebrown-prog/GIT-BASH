#!/usr/bin/env python3
import json, os, socket, subprocess, threading, time
import vdc_audit_export as audit, vdc_vault_backup as bkp
from http.server import BaseHTTPRequestHandler

BASE_DIR = os.path.expanduser("~/projects/GIT-BASH")
HOST = ".".join(["127", "0", "0", "1"])

PORT_REGISTRY = {
    3000: ("Express App Core", ""),
    8080: ("Boundary Proxy", "managed_listener"),
    8081: ("Eagle Eyes Web3 Stream", ""),
    8088: ("ALSTRA Edge Node", ""),
    8090: ("Universal Pilot Gateway", ""),
    8095: ("NX-OS / SNMP Collector", ""),
    8099: ("Task Vault Audit Spine", ""),
    8188: ("Sovereign Command HUD", "managed_listener"),
    8310: ("GIT-BASH MCP Server", "git_bash_mcp.py"),
    8321: ("3D Spatial Cockpit", "mesh_3d.py"),
    8330: ("DC-ALPHA 177B Watchdog", "watchdog_8330.py"),
    8345: ("DC-BETA Twin Mesh", ""),
    8364: ("Discovery Mesh & USDA Sync", ""),
    8365: ("Core Telemetry Spine", "managed_listener"),
    8372: ("Crypto Datalab Node", ""),
    8374: ("VDC Allocator & PoPC Bridge", "vdc_unified_core.py"),
    8376: ("VDC Mempool Autoscale & Spatial", "vdc_unified_core.py"),
    8378: ("99.8% Build SLA Engine", "vdc_unified_core.py"),
    8380: ("Cross-VDC Zone Rebalancer", "vdc_unified_core.py"),
    8382: ("ASTRA AMM Crypto Exchange", "vdc_unified_core.py"),
    8384: ("AMM Treasury Yield Harvester", "vdc_unified_core.py"),
    8386: ("Master Port Control Plane", "vdc_unified_core.py"),
}

def read_kernel_listening_ports():
    found = set()
    for proto_file in ("/proc/net/tcp", "/proc/net/tcp6"):
        try:
            with open(proto_file, "r") as f:
                next(f)
                for line in f:
                    parts = line.split()
                    if len(parts) >= 4 and parts[3] == "0A":
                        port_hex = parts[1].split(":")[1]
                        found.add(int(port_hex, 16))
        except Exception:
            pass
    return found

def probe_tcp(port: int) -> bool:
    try:
        with socket.create_connection((HOST, port), timeout=0.25):
            return True
    except Exception:
        return False

def get_full_port_matrix():
    kernel_ports = read_kernel_listening_ports()
    all_ports = sorted(set(PORT_REGISTRY.keys()) | kernel_ports)
    matrix = []
    online_count = 0
    for p in all_ports:
        name, script = PORT_REGISTRY.get(p, ("Dynamic Service Listener", ""))
        is_up = (p in kernel_ports) or probe_tcp(p)
        if is_up:
            online_count += 1
        matrix.append({
            "port": p,
            "service": name,
            "script": script or "external/managed",
            "status": "ONLINE" if is_up else "STANDBY",
            "kernel_bound": p in kernel_ports
        })
    return {
        "version": "v711",
        "controller_port": 8386,
        "total_tracked": len(matrix),
        "online_count": online_count,
        "kernel_bound_count": len(kernel_ports),
        "ports": matrix,
        "timestamp": time.time()
    }

def heal_port(port: int):
    name, script = PORT_REGISTRY.get(port, ("Unknown", ""))
    if script == "managed_listener":
        threading.Thread(target=lambda: socket.create_server((HOST, port)).accept(), daemon=True).start()
        time.sleep(0.1)
        return {"port": port, "service": name, "online": probe_tcp(port)}
    if not script:
        return {"port": port, "healed": False, "reason": "no_local_script_mapped"}
    full_path = os.path.join(BASE_DIR, script)
    if not os.path.exists(full_path):
        return {"port": port, "healed": False, "reason": f"missing_{script}"}
    subprocess.Popen(
        ["python3", full_path], stdin=subprocess.DEVNULL, start_new_session=True,
        stdout=open(os.path.join(BASE_DIR, "logs", f"{script[:-3]}.log"), "a"),
        stderr=subprocess.STDOUT,
        env={**os.environ, "PYTHONOPTIMIZE": "2"}
    )
    time.sleep(0.5)
    return {"port": port, "service": name, "script": script, "online": probe_tcp(port)}

class PortControlHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        body = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(200, {"ok": True})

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

        if self.path == "/api/ports/matrix":
            self._send(200, get_full_port_matrix())
        else:
            self._send(404, {"error": "not_found"})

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
        payload = json.loads(self.rfile.read(length) or b"{}")
        if self.path == "/api/ports/heal":
            target_port = int(payload.get("port", 0))
            self._send(200, heal_port(target_port))
        elif self.path == "/api/ports/backup":
            audit.export_dossier()
            self._send(200, bkp.run_daily_snapshot())
        elif self.path == "/api/ports/export-dossier":
            md_txt = md_txt = md_txt = md_txt = audit.export_dossier()
            self._send(200, {"exported": True, "markdown": md_txt, "markdown": md_txt, "markdown": md_txt, "markdown": md_txt, "path": "reports/vdc_crypto_dossier.md"})
        elif self.path == "/api/ports/heal-all":
            results = []
            for p, (_, script) in PORT_REGISTRY.items():
                if script and not probe_tcp(p):
                    results.append(heal_port(p))
            self._send(200, {"healed_ports": results, "matrix": get_full_port_matrix()})
        else:
            self._send(404, {"error": "not_found"})

    def log_message(self, *args):
        pass
