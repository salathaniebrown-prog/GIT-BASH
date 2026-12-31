import json
import sqlite3
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

PCM_STATE = {
    "pcm_melt_point_c": 34.0,
    "pcm_latent_reserve_pct": 100.0,
    "pcm_phase": "SOLID_ABSORBING",
    "rack03_kw": 50.12,
    "nvl72_rack_kw": 118.80,
    "combined_dc_kw": 168.92,
    "effective_coolant_c": 32.1,
    "sha256_shares": 0,
    "x11_shares": 0,
    "astra_yield_rate_hr": 30.60,
    "mesh_pulse_hex": "#00ffcc"
}

def fetch_json(port):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=1.0) as r:
            return json.loads(r.read().decode())
    except Exception:
        return {}

def pcm_sync_loop():
    conn = sqlite3.connect(DB_PATH, timeout=10, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS pcm_3d_mesh_feed (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            pcm_phase TEXT,
            latent_reserve_pct REAL,
            coolant_out_c REAL,
            dc_alpha_kw REAL,
            dc_beta_kw REAL,
            sha256_shares INTEGER,
            x11_shares INTEGER,
            astra_yield_rate_hr REAL,
            mesh_pulse_hex TEXT,
            updated_at REAL
        )
    """)
    conn.commit()

    while True:
        phys = fetch_json(8462)
        r3 = fetch_json(8460)
        nvl = fetch_json(8470)

        base_out_c = float(phys.get("immersion_loop", {}).get("outlet_c", 31.4))
        rack03_kw = sum(s["kw_draw"] for s in r3.get("slots", [])) or 50.12
        nvl_kw = float(nvl.get("hardware_specs", {}).get("active_load_kw", 118.80))
        combined_kw = round(rack03_kw + nvl_kw, 2)

        # Thermal load delta from :8470 NVL72 / WSE-3 rack profile against 90 kW nominal PCM capacity
        thermal_load_offset = (nvl_kw - 65.0) * 0.065
        eff_temp = round(base_out_c + thermal_load_offset, 2)

        if eff_temp >= PCM_STATE["pcm_melt_point_c"]:
            drain = max(0.35, (eff_temp - PCM_STATE["pcm_melt_point_c"]) * 0.45)
            PCM_STATE["pcm_latent_reserve_pct"] = max(8.0, round(PCM_STATE["pcm_latent_reserve_pct"] - drain, 2))
            PCM_STATE["pcm_phase"] = "PHASE_TRANSITION_ABSORBING"
            PCM_STATE["mesh_pulse_hex"] = "#ffaa00"
        else:
            PCM_STATE["pcm_latent_reserve_pct"] = min(100.0, round(PCM_STATE["pcm_latent_reserve_pct"] + 0.40, 2))
            PCM_STATE["pcm_phase"] = "SOLID_RESERVE_READY"
            PCM_STATE["mesh_pulse_hex"] = "#00ffcc"

        sv2 = phys.get("stratum_v2", {})
        PCM_STATE["rack03_kw"] = round(rack03_kw, 2)
        PCM_STATE["nvl72_rack_kw"] = round(nvl_kw, 2)
        PCM_STATE["combined_dc_kw"] = combined_kw
        PCM_STATE["effective_coolant_c"] = eff_temp
        PCM_STATE["sha256_shares"] = int(sv2.get("sha256_shares_accepted", 0))
        PCM_STATE["x11_shares"] = int(sv2.get("x11_shares_accepted", 0))
        PCM_STATE["astra_yield_rate_hr"] = round(30.60 * (rack03_kw / 48.47), 2)

        conn.execute("""
            INSERT OR REPLACE INTO pcm_3d_mesh_feed
            (id, pcm_phase, latent_reserve_pct, coolant_out_c, dc_alpha_kw, dc_beta_kw,
             sha256_shares, x11_shares, astra_yield_rate_hr, mesh_pulse_hex, updated_at)
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            PCM_STATE["pcm_phase"], PCM_STATE["pcm_latent_reserve_pct"], eff_temp,
            PCM_STATE["combined_dc_kw"], round(PCM_STATE["combined_dc_kw"] * 0.985, 2),
            PCM_STATE["sha256_shares"], PCM_STATE["x11_shares"],
            PCM_STATE["astra_yield_rate_hr"], PCM_STATE["mesh_pulse_hex"], time.time()
        ))
        conn.commit()
        time.sleep(2)

class PCMHandler(BaseHTTPRequestHandler):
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

        payload = {
            "service": "PCM-3D-MESH-CRYPTO-FEED",
            "port": 8466,
            "pcm_thermal_buffer": {
                "phase": PCM_STATE["pcm_phase"],
                "melt_threshold_c": PCM_STATE["pcm_melt_point_c"],
                "effective_coolant_c": PCM_STATE["effective_coolant_c"],
                "latent_reserve_pct": PCM_STATE["pcm_latent_reserve_pct"]
            },
            "datacenter_twin_sync": {
                "rack03_kw": PCM_STATE["rack03_kw"],
                "nvl72_domain_kw": PCM_STATE["nvl72_rack_kw"],
                "dc_alpha_greensboro_kw": PCM_STATE["combined_dc_kw"],
                "dc_beta_piedmont_kw": round(PCM_STATE["combined_dc_kw"] * 0.985, 2),
                "mesh_3d_port": 8321,
                "mesh_pulse_hex": PCM_STATE["mesh_pulse_hex"]
            },
            "crypto_platform_feed": {
                "harvester_port": 8384,
                "amm_crypto_port": 8382,
                "sha256_shares": PCM_STATE["sha256_shares"],
                "x11_shares": PCM_STATE["x11_shares"],
                "projected_astra_per_hr": PCM_STATE["astra_yield_rate_hr"]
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
    threading.Thread(target=pcm_sync_loop, daemon=True).start()
    HTTPServer(("127.0.0.1", 8466), PCMHandler).serve_forever()
