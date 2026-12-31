import json
import sqlite3
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

CATALOG = {
    "VR200-NVL72": {
        "name": "NVIDIA Vera Rubin (VR200 NVL72 Rack)",
        "gpus": 72,
        "memory_type": "288 GB HBM4 / GPU (20.7 TB Pool)",
        "mem_bw_tbs": 19.2,
        "nvlink_bw_tbs": 3.0,
        "capex_usd": 7800000,
        "cloud_reserved_hr": 619.20,
        "power_kw": 135.0
    },
    "GB200-NVL72": {
        "name": "NVIDIA GB200 Grace Blackwell NVL72",
        "gpus": 72,
        "memory_type": "192 GB HBM3e / GPU (13.8 TB Pool)",
        "mem_bw_tbs": 8.0,
        "nvlink_bw_tbs": 1.8,
        "capex_usd": 4680000,
        "cloud_reserved_hr": 648.00,
        "power_kw": 120.0
    },
    "CEREBRAS-CS3": {
        "name": "Cerebras CS-3 (WSE-3 Wafer-Scale)",
        "gpus": 1,
        "memory_type": "44 GB On-Chip Wafer SRAM (900K Cores)",
        "mem_bw_tbs": 21.0,
        "nvlink_bw_tbs": 1.2,
        "capex_usd": 2500000,
        "cloud_reserved_hr": 185.00,
        "power_kw": 23.0
    },
    "MI355X-8X": {
        "name": "AMD Instinct MI355X (8-GPU Node)",
        "gpus": 8,
        "memory_type": "288 GB HBM3e / GPU (2.3 TB Pool)",
        "mem_bw_tbs": 8.0,
        "nvlink_bw_tbs": 1.5,
        "capex_usd": 310000,
        "cloud_reserved_hr": 68.80,
        "power_kw": 11.2
    }
}

ACTIVE_STATE = {
    "profile": "VR200-NVL72",
    "mode": "nvswitch",
    "utilization_pct": 88.0,
    "astra_usd_rate": 1.25
}

def get_live_astra_hr():
    try:
        with urllib.request.urlopen("http://127.0.0", timeout=0.8) as r:
            d = json.loads(r.read().decode())
        return float(d.get("crypto_platform_feed", {}).get("projected_astra_per_hr", 30.60))
    except Exception:
        return 30.60

def compute_virtualization_state(mode=None, active_profile=None, util_pct=None):
    if mode:
        ACTIVE_STATE["mode"] = mode
    if active_profile and active_profile in CATALOG:
        ACTIVE_STATE["profile"] = active_profile
    if util_pct is not None:
        ACTIVE_STATE["utilization_pct"] = max(10.0, min(100.0, float(util_pct)))

    cur_mode = ACTIVE_STATE["mode"]
    cur_prof = ACTIVE_STATE["profile"]
    cur_util = ACTIVE_STATE["utilization_pct"]
    hw = CATALOG[cur_prof]

    if cur_mode == "vfio":
        interconnect = "VFIO PCIe Gen5 Passthrough (Capped)"
        effective_fabric_gbs = 128.0
        mig_slices_total = hw["gpus"]
        isolation = "Single-GPU VM Passthrough"
    elif cur_mode == "mig":
        interconnect = "SR-IOV + 7x MIG Hardware Partitions"
        effective_fabric_gbs = 600.0
        mig_slices_total = hw["gpus"] * 7
        isolation = "Hardware-Isolated HBM + Fault Isolation"
    else:
        interconnect = "NVSwitch-Aware Bare-Metal Domain"
        effective_fabric_gbs = hw["nvlink_bw_tbs"] * 1000.0
        mig_slices_total = hw["gpus"]
        isolation = "Full Coherent Rack Domain"

    # CapEx vs Cloud OpEx + ASTRA Yield Break-Even Math
    eff_kw = round(hw["power_kw"] * (cur_util / 100.0), 2)
    astra_hr = get_live_astra_hr()
    scale_mult = max(1.0, hw["power_kw"] / 48.47)
    scaled_astra_hr = round(astra_hr * scale_mult * (cur_util / 100.0), 2)

    cloud_avoided_hr = hw["cloud_reserved_hr"] * (cur_util / 100.0)
    power_cost_hr = eff_kw * 0.085  # $0.085/kWh industrial NC rate
    crypto_offset_hr = scaled_astra_hr * ACTIVE_STATE["astra_usd_rate"]
    net_hourly_savings = max(1.0, round(cloud_avoided_hr + crypto_offset_hr - power_cost_hr, 2))
    payback_hours = round(hw["capex_usd"] / net_hourly_savings, 1)
    payback_months = round(payback_hours / 730.0, 1)

    now = time.time()
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS nvl72_hypervisor_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            profile_id TEXT,
            virt_mode TEXT,
            effective_fabric_gbs REAL,
            mig_slices INTEGER,
            capex_usd INTEGER,
            cloud_hr_usd REAL,
            power_kw REAL,
            payback_months REAL,
            updated_at REAL
        )
    """)
    conn.execute("""
        INSERT OR REPLACE INTO nvl72_hypervisor_state
        (id, profile_id, virt_mode, effective_fabric_gbs, mig_slices, capex_usd, cloud_hr_usd, power_kw, payback_months, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        cur_prof, cur_mode, effective_fabric_gbs, mig_slices_total,
        hw["capex_usd"], hw["cloud_reserved_hr"], eff_kw, payback_months, now
    ))
    conn.commit()
    conn.close()

    return {
        "service": "NVL72-HYPERVISOR-UPGRADE",
        "port": 8470,
        "active_rack_profile": cur_prof,
        "hardware_specs": {
            **hw,
            "active_load_kw": eff_kw
        },
        "hypervisor_topology": {
            "mode": cur_mode.upper(),
            "interconnect": interconnect,
            "effective_fabric_gbs": effective_fabric_gbs,
            "mig_virtual_gpu_slices": mig_slices_total,
            "isolation_level": isolation
        },
        "breakeven_roi": {
            "utilization_pct": cur_util,
            "scaled_astra_per_hr": scaled_astra_hr,
            "cloud_opex_avoided_hr": round(cloud_avoided_hr, 2),
            "power_opex_hr": round(power_cost_hr, 2),
            "net_savings_per_hr": net_hourly_savings,
            "payback_months": payback_months
        }
    }

class NVL72Handler(BaseHTTPRequestHandler):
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

        mode = None
        if "mode=vfio" in self.path:
            mode = "vfio"
        elif "mode=mig" in self.path:
            mode = "mig"
        elif "mode=nvswitch" in self.path:
            mode = "nvswitch"

        profile = None
        for key in CATALOG:
            if f"profile={key}" in self.path:
                profile = key
                break

        util = None
        if "util=" in self.path:
            try:
                part = self.path.split("util=")[1].split("&")[0]
                util = float(part)
            except Exception:
                pass

        body = json.dumps(compute_virtualization_state(mode, profile, util), indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    compute_virtualization_state("nvswitch", "VR200-NVL72", 88.0)
    HTTPServer(("127.0.0.1", 8470), NVL72Handler).serve_forever()
