import json
import sqlite3
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

DB_PATH = "astra_vdc_floor.db"

TOPOLOGY = {
    "ddr5_node": {
        "platform": "Dual-Socket EPYC 9005 (24-Channel)",
        "dpc_mode": 1,
        "dimm_config": "24x 128GB RDIMM (3.0 TB)",
        "mt_s": 6400,
        "peak_bw_gbs": 1228.8
    },
    "accelerator_fabric": {
        "hbm3e_pool_gb": 1440,
        "hbm3e_bw_tbs": 8.0,
        "pcie_gen5_dma_cap_gbs": 64.0,
        "nvlink5_fabric_tbs": 1.8,
        "gpudirect_rdma": True
    },
    "cxl_numa_tier": {
        "local_ddr5_ns": 88,
        "remote_numa_ns": 145,
        "cxl_2_0_pool_tb": 8.0,
        "cxl_latency_ns": 235
    }
}

def compute_fabric_state(dpc_mode=1):
    # Enforce 1 DPC (6400 MT/s) vs 2 DPC (4400 MT/s, ~31% penalty)
    if dpc_mode == 2:
        TOPOLOGY["ddr5_node"]["dpc_mode"] = 2
        TOPOLOGY["ddr5_node"]["dimm_config"] = "32x 256GB 3DS-RDIMM (8.0 TB)"
        TOPOLOGY["ddr5_node"]["mt_s"] = 4400
        TOPOLOGY["ddr5_node"]["peak_bw_gbs"] = 844.8
    else:
        TOPOLOGY["ddr5_node"]["dpc_mode"] = 1
        TOPOLOGY["ddr5_node"]["dimm_config"] = "24x 128GB RDIMM (3.0 TB)"
        TOPOLOGY["ddr5_node"]["mt_s"] = 6400
        TOPOLOGY["ddr5_node"]["peak_bw_gbs"] = 1228.8

    try:
        with urllib.request.urlopen("http://127.0.0.1:8462", timeout=1.0) as r:
            phys = json.loads(r.read().decode())
        pcie_live = float(phys.get("silicon_thermals", {}).get("pcie_gen5_bus_gbps", 63.0))
    except Exception:
        pcie_live = 63.0

    dma_util_pct = round((pcie_live / TOPOLOGY["accelerator_fabric"]["pcie_gen5_dma_cap_gbs"]) * 100.0, 1)
    gds_bypass_active = dma_util_pct >= 85.0

    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS rack_memory_fabric (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            dpc_mode INTEGER,
            ddr5_mt_s INTEGER,
            ddr5_bw_gbs REAL,
            pcie_dma_util_pct REAL,
            gds_bypass_active INTEGER,
            cxl_pool_tb REAL,
            updated_at REAL
        )
    """)
    conn.execute("""
        INSERT OR REPLACE INTO rack_memory_fabric
        (id, dpc_mode, ddr5_mt_s, ddr5_bw_gbs, pcie_dma_util_pct, gds_bypass_active, cxl_pool_tb, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    """, (
        TOPOLOGY["ddr5_node"]["dpc_mode"],
        TOPOLOGY["ddr5_node"]["mt_s"],
        TOPOLOGY["ddr5_node"]["peak_bw_gbs"],
        dma_util_pct,
        1 if gds_bypass_active else 0,
        TOPOLOGY["cxl_numa_tier"]["cxl_2_0_pool_tb"],
        time.time()
    ))
    conn.commit()
    conn.close()

    return {
        "service": "RACK-MEMORY-FABRIC",
        "port": 8464,
        "ddr5_subsystem": TOPOLOGY["ddr5_node"],
        "hbm3e_pcie_dma": {
            **TOPOLOGY["accelerator_fabric"],
            "pcie_gen5_live_gbs": pcie_live,
            "dma_saturation_pct": dma_util_pct,
            "gpudirect_storage_bypass": "ENGAGED" if gds_bypass_active else "STANDBY"
        },
        "numa_cxl_tiering": TOPOLOGY["cxl_numa_tier"]
    }

class FabricHandler(BaseHTTPRequestHandler):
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

        dpc = 2 if "dpc=2" in self.path else 1
        body = json.dumps(compute_fabric_state(dpc), indent=2).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    compute_fabric_state(1)
    HTTPServer(("127.0.0.1", 8464), FabricHandler).serve_forever()
