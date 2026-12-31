#!/usr/bin/env python3
import json, os, sqlite3, time
from http.server import BaseHTTPRequestHandler

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
TOTAL_GPUS = 1024
VRAM_PER_GPU_GB = 80
TOTAL_VRAM_GB = TOTAL_GPUS * VRAM_PER_GPU_GB
TOTAL_ECC_RAM_TB = 128.0

def get_termux_ram():
    tot, avail = 0.0, 0.0
    for l in open("/proc/meminfo"):
        if l.startswith("MemTotal:"): tot = round(int(l.split()[1]) / 1024.0, 1)
        elif l.startswith("MemAvailable:"): avail = round(int(l.split()[1]) / 1024.0, 1)
    return {"host_total_mb": tot, "host_avail_mb": avail, "host_status": "OPTIMAL" if avail >= 800 else "LEAN_GUARD_ACTIVE"}

def get_dc_gpu_ram():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("CREATE TABLE IF NOT EXISTS gpu_ram_pools (pool_id TEXT PRIMARY KEY, dc_zone TEXT, gpus_alloc INTEGER, vram_gb INTEGER, ecc_ram_tb REAL, nvlink_gbps INTEGER, updated_at REAL)")
        if c.execute("SELECT COUNT(*) FROM gpu_ram_pools").fetchone()[0] == 0:
            now = time.time()
            c.execute("INSERT INTO gpu_ram_pools VALUES ('ALPHA-GPU-RAM','DC-ALPHA-GREENSBORO',512,40960,64.0,900,?)", (now,))
            c.execute("INSERT INTO gpu_ram_pools VALUES ('BETA-GPU-RAM','DC-BETA-PIEDMONT',512,40960,64.0,900,?)", (now,))
        active_slices = c.execute("SELECT COALESCE(SUM(h100_slices), 1024) FROM vdc_tenants WHERE status='ACTIVE'").fetchone()[0]
        pools = [dict(zip(("pool_id","dc_zone","gpus_alloc","vram_gb","ecc_ram_tb","nvlink_gbps"), r)) for r in c.execute("SELECT pool_id,dc_zone,gpus_alloc,vram_gb,ecc_ram_tb,nvlink_gbps FROM gpu_ram_pools").fetchall()]
    used_vram = min(TOTAL_VRAM_GB, active_slices * VRAM_PER_GPU_GB)
    used_ram_tb = round((active_slices / TOTAL_GPUS) * TOTAL_ECC_RAM_TB, 2)
    return {"version": "v750", "datacenter_gpu": {"total_gpus": TOTAL_GPUS, "active_gpus": active_slices, "total_vram_gb": TOTAL_VRAM_GB, "allocated_vram_gb": used_vram, "nvlink_bw_gbps": 900}, "datacenter_ram": {"total_ecc_tb": TOTAL_ECC_RAM_TB, "allocated_ecc_tb": used_ram_tb, "free_ecc_tb": round(TOTAL_ECC_RAM_TB - used_ram_tb, 2)}, "termux_host_ram": get_termux_ram(), "pools": pools}

class GPURAMHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        b = json.dumps(data, indent=2).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"); self.send_header("Access-Control-Allow-Headers", "Content-Type"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self): self._send(200, {"ok": True})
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

        if self.path == "/api/vdc/resources": return self._send(200, get_dc_gpu_ram())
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
        p = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path == "/api/vdc/gpu-ram/balance":
            with sqlite3.connect(DB_PATH, timeout=30.0) as c:
                c.execute("UPDATE gpu_ram_pools SET gpus_alloc=512, vram_gb=40960, ecc_ram_tb=64.0, updated_at=?", (time.time(),))
            return self._send(200, {"balanced": True, "resources": get_dc_gpu_ram()})
        self._send(404, {"error": "not_found"})
    def log_message(self, *a): pass
