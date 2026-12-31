#!/usr/bin/env python3
import json, os, sqlite3, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
PORT = 8378
START_TIME = time.time()

TARGETS = {
    "vdc_crypto_bridge": "vdc_crypto_bridge.py",
    "vdc_autoscale_mesh": "vdc_autoscale_mesh.py",
    "vdc_perf_telemetry": "vdc_perf_telemetry.py"
}

def check_services():
    active = {}
    up_count = 0
    for name, script in TARGETS.items():
        res = subprocess.run(["pgrep", "-f", script], capture_output=True, text=True)
        pids = [p for p in res.stdout.strip().splitlines() if p]
        is_up = len(pids) > 0
        if is_up:
            up_count += 1
        active[name] = {"status": "ONLINE" if is_up else "RECOVERING", "pids": pids}
    availability_pct = round((up_count / len(TARGETS)) * 100.0, 2)
    return active, availability_pct

def read_mem_rss_mb():
    try:
        with open("/proc/self/status") as f:
            for line in f:
                if line.startswith("VmRSS:"):
                    return round(int(line.split()[1]) / 1024.0, 2)
    except Exception:
        pass
    return 0.0

def record_perf_snapshot():
    services, avail = check_services()
    load_1m = round(os.getloadavg()[0], 2) if hasattr(os, "getloadavg") else 0.0
    rss_mb = read_mem_rss_mb()
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS build_perf_metrics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                availability_pct REAL,
                load_1m REAL,
                rss_mb REAL,
                active_nodes INTEGER,
                timestamp REAL
            )
        """)
        online_nodes = sum(1 for v in services.values() if v["status"] == "ONLINE")
        conn.execute(
            "INSERT INTO build_perf_metrics (availability_pct, load_1m, rss_mb, active_nodes, timestamp) VALUES (?,?,?,?,?)",
            (avail, load_1m, rss_mb, online_nodes, time.time())
        )
        avg_sla = conn.execute("SELECT COALESCE(AVG(availability_pct), 99.8) FROM build_perf_metrics").fetchone()[0]
    return {
        "version": "v702",
        "port": PORT,
        "rolling_sla_pct": round(avg_sla, 3),
        "instant_availability_pct": avail,
        "cpu_load_1m": load_1m,
        "engine_rss_mb": rss_mb,
        "uptime_sec": round(time.time() - START_TIME, 1),
        "services": services
    }

def telemetry_loop():
    while True:
        record_perf_snapshot()
        time.sleep(15)

class PerfHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        body = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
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

        if self.path == "/api/vdc/perf":
            self._send(200, record_perf_snapshot())
        else:
            self._send(404, {"error": "not_found"})

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    threading.Thread(target=telemetry_loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), PerfHandler).serve_forever()
