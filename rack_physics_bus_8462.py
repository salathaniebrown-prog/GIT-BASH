import gc
import hashlib
import json
import random
import sqlite3
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

STATE = {
    "coolant_in_c": 26.8,
    "coolant_out_c": 31.4,
    "flow_lpm": 42.0,
    "gpu_junction_c": 54.0,
    "asic_board_c": 61.5,
    "pcie_gen5_gbps": 61.2,
    "mem_trim_events": 0,
    "ws_9000d_prime": {
        "node_id": "WS-9000D-PRIME",
        "chassis": "Corsair 9000D Super-Tower",
        "gpu_96gb_vram_c": 51.2,
        "gpu_96gb_hotspot_c": 62.4,
        "cpu_256gb_ram_die_c": 46.8,
        "ddr5_dimm_c": 38.5,
        "nvme_36tb_temp_c": 36.2,
        "nvme_36tb_tbw_tb": 14.82,
        "nvme_36tb_health_pct": 99.6,
        "vault_hot_tier_role": "PRIMARY_NVME_INGEST"
    },
    "stratum_v2": {
        "protocol": "Stratum/2.0-Noise",
        "sha256_shares_accepted": 0,
        "x11_shares_accepted": 0,
        "stale_shares": 0,
        "last_nonce_hex": "0x00000000",
        "last_share_hash": "",
        "difficulty_target": "0000ffff",
        "last_job_id": "job_0000"
    }
}

def get_ram_pct():
    try:
        info = {}
        with open("/proc/meminfo") as f:
            for line in f:
                k, v = line.split(":")
                info[k.strip()] = int(v.split()[0])
        used = info["MemTotal"] - info.get("MemAvailable", info["MemFree"])
        return round((used / info["MemTotal"]) * 100.0, 1)
    except Exception:
        return 0.0

def mine_virtual_share(algo_tag, throttle_pct):
    nonce = random.getrandbits(32)
    header = f"RACK03:{algo_tag}:{time.time_ns()}:{nonce}".encode()
    digest = hashlib.sha256(hashlib.sha256(header).digest()).hexdigest()
    accepted = random.random() < (0.992 * (throttle_pct / 100.0))
    return nonce, digest, accepted

def physics_and_stratum_loop():
    conn = sqlite3.connect(DB_PATH, timeout=10, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS rack_physics_telemetry (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            coolant_in_c REAL,
            coolant_out_c REAL,
            delta_t_c REAL,
            flow_lpm REAL,
            gpu_junction_c REAL,
            asic_board_c REAL,
            pcie_gen5_gbps REAL,
            sha256_shares INTEGER,
            x11_shares INTEGER,
            last_nonce TEXT,
            ram_pct REAL,
            updated_at REAL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS ws9000d_hardware_telemetry (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            gpu_96gb_vram_c REAL,
            cpu_256gb_ram_die_c REAL,
            nvme_36tb_temp_c REAL,
            nvme_36tb_tbw_tb REAL,
            nvme_36tb_health_pct REAL,
            updated_at REAL
        )
    """)
    conn.commit()
    job_seq = 1000

    while True:
        try:
            with urllib.request.urlopen("http://127.0.0", timeout=1.0) as r:
                r3 = json.loads(r.read().decode())
            slots = r3.get("slots", [])
            total_kw = sum(s["kw_draw"] for s in slots) or 50.12
            slot_c_kw = next((s["kw_draw"] for s in slots if s["slot_id"] == "RACK03-SLOT-C"), 1.65)
            throttle = min((s["throttle_pct"] for s in slots), default=100)
        except Exception:
            total_kw, slot_c_kw, throttle = 50.12, 1.65, 100

        # 1. Rack-03 immersion loop thermodynamics
        delta_t = round(total_kw / (0.0697 * STATE["flow_lpm"]), 2)
        target_out = round(STATE["coolant_in_c"] + delta_t, 2)
        STATE["coolant_out_c"] = round(STATE["coolant_out_c"] + (target_out - STATE["coolant_out_c"]) * 0.25, 2)

        # 2. 80x RTX 5090 & Antminer X9 thermal inertia
        target_gpu = 34.0 + (total_kw * 0.46)
        target_asic = 38.0 + (total_kw * 0.50)
        STATE["gpu_junction_c"] = round(STATE["gpu_junction_c"] + (target_gpu - STATE["gpu_junction_c"]) * 0.2, 1)
        STATE["asic_board_c"] = round(STATE["asic_board_c"] + (target_asic - STATE["asic_board_c"]) * 0.2, 1)
        STATE["pcie_gen5_gbps"] = round(63.0 * (throttle / 100.0), 2)

        # 3. WS-9000D-PRIME (96GB VRAM | 256GB RAM | 36TB NVMe) thermals & SMART wear
        ws = STATE["ws_9000d_prime"]
        load_ratio = slot_c_kw / 1.65
        ws["gpu_96gb_vram_c"] = round(ws["gpu_96gb_vram_c"] + ((36.0 + 16.5 * load_ratio) - ws["gpu_96gb_vram_c"]) * 0.2, 1)
        ws["gpu_96gb_hotspot_c"] = round(ws["gpu_96gb_vram_c"] + 11.2, 1)
        ws["cpu_256gb_ram_die_c"] = round(ws["cpu_256gb_ram_die_c"] + ((34.0 + 13.5 * load_ratio) - ws["cpu_256gb_ram_die_c"]) * 0.2, 1)
        ws["ddr5_dimm_c"] = round(31.5 + 7.2 * load_ratio, 1)
        ws["nvme_36tb_temp_c"] = round(31.0 + 5.4 * load_ratio, 1)
        ws["nvme_36tb_tbw_tb"] = round(ws["nvme_36tb_tbw_tb"] + 0.0001, 4)
        ws["nvme_36tb_health_pct"] = round(max(0.0, 100.0 - (ws["nvme_36tb_tbw_tb"] / 21600.0) * 100.0), 3)

        # 4. Stratum v2 share emission
        job_seq += 1
        n_gpu, h_gpu, ok_gpu = mine_virtual_share("SHA256-80X5090", throttle)
        n_asic, h_asic, ok_asic = mine_virtual_share("X11-ANTMINER-X9", throttle)
        sv2 = STATE["stratum_v2"]
        sv2["last_job_id"] = f"sv2_{job_seq}"
        if ok_gpu:
            sv2["sha256_shares_accepted"] += random.randint(3, 6)
            sv2["last_nonce_hex"] = f"0x{n_gpu:08x}"
            sv2["last_share_hash"] = h_gpu[:24]
        else:
            sv2["stale_shares"] += 1
        if ok_asic:
            sv2["x11_shares_accepted"] += 1
            sv2["last_nonce_hex"] = f"0x{n_asic:08x}"
            sv2["last_share_hash"] = h_asic[:24]

        # 5. Host RAM pressure guard
        ram_pct = get_ram_pct()
        if ram_pct >= 72.0:
            gc.collect()
            conn.execute("PRAGMA shrink_memory;")
            STATE["mem_trim_events"] += 1

        now = time.time()
        conn.execute("""
            INSERT OR REPLACE INTO rack_physics_telemetry
            (id, coolant_in_c, coolant_out_c, delta_t_c, flow_lpm, gpu_junction_c, asic_board_c,
             pcie_gen5_gbps, sha256_shares, x11_shares, last_nonce, ram_pct, updated_at)
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            STATE["coolant_in_c"], STATE["coolant_out_c"], delta_t, STATE["flow_lpm"],
            STATE["gpu_junction_c"], STATE["asic_board_c"], STATE["pcie_gen5_gbps"],
            sv2["sha256_shares_accepted"], sv2["x11_shares_accepted"], sv2["last_nonce_hex"],
            ram_pct, now
        ))
        conn.execute("""
            INSERT OR REPLACE INTO ws9000d_hardware_telemetry
            (id, gpu_96gb_vram_c, cpu_256gb_ram_die_c, nvme_36tb_temp_c, nvme_36tb_tbw_tb, nvme_36tb_health_pct, updated_at)
            VALUES (1, ?, ?, ?, ?, ?, ?)
        """, (
            ws["gpu_96gb_vram_c"], ws["cpu_256gb_ram_die_c"],
            ws["nvme_36tb_temp_c"], ws["nvme_36tb_tbw_tb"], ws["nvme_36tb_health_pct"], now
        ))
        conn.commit()
        time.sleep(2)

class PhysicsHandler(BaseHTTPRequestHandler):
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

        ram_pct = get_ram_pct()
        payload = {
            "service": "RACK-PHYSICS-STRATUM-BUS",
            "port": 8462,
            "immersion_loop": {
                "inlet_c": STATE["coolant_in_c"],
                "outlet_c": STATE["coolant_out_c"],
                "delta_t_c": round(STATE["coolant_out_c"] - STATE["coolant_in_c"], 2),
                "flow_lpm": STATE["flow_lpm"]
            },
            "silicon_thermals": {
                "rtx5090_80x_junction_c": STATE["gpu_junction_c"],
                "antminer_x9_board_c": STATE["asic_board_c"],
                "pcie_gen5_bus_gbps": STATE["pcie_gen5_gbps"]
            },
            "ws_9000d_prime": STATE["ws_9000d_prime"],
            "stratum_v2": STATE["stratum_v2"],
            "host_memory_guard": {
                "ram_used_pct": ram_pct,
                "trim_cycles": STATE["mem_trim_events"]
            }
        }
        body = json.dumps(payload, indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    threading.Thread(target=physics_and_stratum_loop, daemon=True).start()
    HTTPServer(("127.0.0.1", 8462), PhysicsHandler).serve_forever()
