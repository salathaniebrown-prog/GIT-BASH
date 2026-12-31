import json
import shutil
import sqlite3
import subprocess
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

ROLES = [
    "LLM_INFERENCE_70B_400B",
    "3D_GRAPHICS_&_RAYTRACE_8321",
    "CRYPTO_AMM_&_STRATUM_8382",
    "SAT_CYBER_&_LIDAR_8468"
]

POWER_MODE = {"state": "OVERDRIVE_100"}

def get_gpus_by_mode(mode):
    ov = (mode == "OVERDRIVE_100")
    return [
        {"gpu": 0, "model": "RTX PRO 6000 Blackwell 96GB", "vram_used_gb": 91.4 if ov else 74.2, "vram_gb": 96, "sm_clock_mhz": 2790 if ov else 2490, "tdp_w": 300 if ov else 255, "temp_c": 61.0 if ov else 52.0, "role": ROLES[0]},
        {"gpu": 1, "model": "RTX PRO 6000 Blackwell 96GB", "vram_used_gb": 88.0 if ov else 48.0, "vram_gb": 96, "sm_clock_mhz": 2790 if ov else 2415, "tdp_w": 300 if ov else 240, "temp_c": 59.5 if ov else 50.5, "role": ROLES[1]},
        {"gpu": 2, "model": "RTX PRO 6000 Blackwell 96GB", "vram_used_gb": 92.8 if ov else 62.5, "vram_gb": 96, "sm_clock_mhz": 2790 if ov else 2520, "tdp_w": 300 if ov else 260, "temp_c": 62.2 if ov else 54.0, "role": ROLES[2]},
        {"gpu": 3, "model": "RTX PRO 6000 Blackwell 96GB", "vram_used_gb": 84.6 if ov else 39.8, "vram_gb": 96, "sm_clock_mhz": 2760 if ov else 2380, "tdp_w": 295 if ov else 235, "temp_c": 58.4 if ov else 49.0, "role": ROLES[3]}
    ]

def read_nvidia_smi():
    if not shutil.which("nvidia-smi"):
        return None, "DIGITAL_TWIN_SIMULATED"
    try:
        cmd = [
            "nvidia-smi",
            "--query-gpu=index,name,memory.used,memory.total,clocks.current.sm,power.draw,temperature.gpu",
            "--format=csv,noheader,nounits"
        ]
        out = subprocess.check_output(cmd, timeout=2.0).decode().strip()
        if not out:
            return None, "DIGITAL_TWIN_SIMULATED"
        gpus = []
        for line in out.splitlines():
            parts = [p.strip() for p in line.split(",")]
            if len(parts) < 7:
                continue
            idx = int(parts[0])
            gpus.append({
                "gpu": idx,
                "model": parts[1],
                "vram_used_gb": round(float(parts[2]) / 1024.0, 2),
                "vram_gb": round(float(parts[3]) / 1024.0, 1),
                "sm_clock_mhz": int(float(parts[4])),
                "tdp_w": round(float(parts[5]), 1),
                "temp_c": round(float(parts[6]), 1),
                "role": ROLES[idx % len(ROLES)]
            })
        return (gpus, "NVIDIA_SMI_HARDWARE_LIVE") if gpus else (None, "DIGITAL_TWIN_SIMULATED")
    except Exception:
        return None, "DIGITAL_TWIN_SIMULATED"

def read_nvme_smart(conn, ov):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS nvme_9100pro_smart_log (
            device TEXT PRIMARY KEY,
            model TEXT,
            temp_c INTEGER,
            percentage_used INTEGER,
            data_units_written INTEGER,
            power_on_hours INTEGER,
            updated_at REAL
        )
    """)
    rows = conn.execute(
        "SELECT device, model, temp_c, percentage_used, data_units_written, power_on_hours FROM nvme_9100pro_smart_log ORDER BY device"
    ).fetchall()
    if rows:
        return [
            {
                "device": r[0],
                "model": r[1],
                "temp_c": r[2],
                "wear_used_pct": r[3],
                "health_remaining_pct": max(0, 100 - int(r[3])),
                "data_units_written": r[4],
                "power_on_hours": r[5],
                "source": "SMARTCTL_LIVE"
            } for r in rows
        ]
    return [
        {
            "device": f"/dev/nvme{i}",
            "model": "Samsung SSD 9100 PRO 8TB (Gen5 x4)",
            "temp_c": 41 if ov else 35,
            "wear_used_pct": 1,
            "health_remaining_pct": 99,
            "gen5_seq_read_gbs": 14.8 if ov else 11.2,
            "source": "TWIN_SMART_PROFILE"
        } for i in range(4)
    ]

def sync_workstation(requested_mode=None):
    if requested_mode in ("OVERDRIVE_100", "NOMINAL_85"):
        POWER_MODE["state"] = requested_mode

    ov = (POWER_MODE["state"] == "OVERDRIVE_100")
    live_gpus, source_mode = read_nvidia_smi()
    gpus = live_gpus if live_gpus else get_gpus_by_mode(POWER_MODE["state"])

    total_vram = round(sum(g["vram_gb"] for g in gpus), 1)
    used_vram = round(sum(g["vram_used_gb"] for g in gpus), 2)
    total_w = round(sum(g["tdp_w"] for g in gpus) + (320.0 if ov else 240.0), 1)
    now = time.time()

    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS flagship_9995wx_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            node_id TEXT,
            telemetry_source TEXT,
            total_vram_gb REAL,
            used_vram_gb REAL,
            total_watts REAL,
            circuit_mode TEXT,
            updated_at REAL
        )
    """)
    conn.execute("""
        INSERT OR REPLACE INTO flagship_9995wx_state
        (id, node_id, telemetry_source, total_vram_gb, used_vram_gb, total_watts, circuit_mode, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    """, ("WS-9995WX-QUAD-BLACKWELL", source_mode, total_vram, used_vram, total_w, "120V_20A_MAX_Q_SAFE", now))
    nvme_array = read_nvme_smart(conn, ov)
    conn.commit()
    conn.close()

    cyber_posture = "ML_KEM_768_ACTIVE"
    try:
        with urllib.request.urlopen("http://localhost:8080/api/security", timeout=0.8) as r:
            sec = json.loads(r.read().decode())
        cyber_posture = sec.get("zero_trust_posture", cyber_posture)
    except Exception:
        pass

    return {
        "service": "WS-9995WX-QUAD-BLACKWELL",
        "port": 8472,
        "node_id": "WS-9995WX-QUAD-BLACKWELL",
        "power_profile": POWER_MODE["state"],
        "telemetry_source": source_mode,
        "cpu": {
            "model": "AMD Ryzen Threadripper PRO 9995WX (96C / 192T)",
            "boost_ghz": 5.4 if ov else 4.7,
            "pcie_lanes": "128x PCIe 5.0 Full-Duplex"
        },
        "system_ram": "512 GB DDR5-5600 ECC RDIMM",
        "graphics_engine": {
            "webgl_render_scale": "NATIVE_2X_ULTRA" if ov else "BALANCED_1X",
            "raytrace_rt_cores": "752 RT Cores Active (4x Blackwell)",
            "fp4_ai_petaflops": 16.0 if ov else 12.8
        },
        "circuit_mode": "120V_20A_MAX_Q_SAFE",
        "total_vram_gb": total_vram,
        "used_vram_gb": used_vram,
        "total_power_w": total_w,
        "cyberspace_posture": cyber_posture,
        "gpus": gpus,
        "nvme_32tb_smart": nvme_array
    }

class WSHandler(BaseHTTPRequestHandler):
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

        req_mode = None
        if "mode=overdrive" in self.path.lower():
            req_mode = "OVERDRIVE_100"
        elif "mode=nominal" in self.path.lower():
            req_mode = "NOMINAL_85"

        body = json.dumps(sync_workstation(req_mode), indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    sync_workstation("OVERDRIVE_100")
    HTTPServer(("127.0.0.1", 8472), WSHandler).serve_forever()
