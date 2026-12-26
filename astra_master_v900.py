import json
import os
import sqlite3
import subprocess
import time
import urllib.request

DB_PATH = "astra_vdc_floor.db"

# Canonical v1 -> v900 Non-Overlapping Port Map
PORT_MEMORY = [
    (8080, "Master Cloud Gateway & Security", "astra_cloud_gateway_8080.py"),
    (8321, "3D Spatial Cockpit (Original Core)", "EXTERNAL_3D_CORE"),
    (8322, "Unified Non-Invasive Proxy + Deck", "cockpit_noninvasive_proxy_8322.py"),
    (8382, "AMM-Crypto Liquidity Router", "EXTERNAL_CRYPTO_AMM"),
    (8384, "Harvester Yield Ledger", "EXTERNAL_HARVESTER"),
    (8412, "PCIe DMA Power Rail Guard", "z8_pcie_dma_power_8412.py"),
    (8452, "Rack-03 Immersion ATS", "EXTERNAL_RACK03_ATS"),
    (8454, "S3/Glacier Cold Archival", "aws_s3_glacier_8454.py"),
    (8460, "Rack-03 & Corsair 9000D Registry", "rack03_autosync.py"),
    (8462, "Thermodynamics & Stratum v2", "rack_physics_bus_8462.py"),
    (8464, "DDR5 / HBM3e / CXL Memory Fabric", "rack_mem_fabric_8464.py"),
    (8466, "PCM Thermal Buffer & Dual-DC", "pcm_3d_feed_8466.py"),
    (8468, "TRL-7 SALATHOCTO-PRIME LiDAR", "trl7_salathocto_bus_8468.py"),
    (8470, "NVL72 / WSE-3 Hypervisor", "nvl72_hypervisor_upgrade_8470.py"),
    (8472, "9995WX Quad-Blackwell + 9100 Pro", "workstation_9995wx_8472.py")
]

def check_port(port):
    try:
        with urllib.request.urlopen(f"http://localhost:{port}/", timeout=0.9) as r:
            return r.status == 200
    except Exception:
        return False

def sync_memory():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS v900_port_memory (
            port INTEGER PRIMARY KEY,
            subsystem TEXT,
            script_file TEXT,
            status TEXT,
            last_verified REAL
        )
    """)
    now = time.time()
    for port, name, script in PORT_MEMORY:
        alive = check_port(port)
        if not alive and not script.startswith("EXTERNAL_") and os.path.exists(script):
            env = os.environ.copy()
            env["PYTHONOPTIMIZE"] = "2"
            env["MALLOC_ARENA_MAX"] = "2"
            subprocess.Popen(["python3", script], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env)
            time.sleep(0.4)
            alive = check_port(port)
        status = "ACTIVE_LOCKED" if alive else "STANDBY_EXTERNAL"
        conn.execute("""
            INSERT OR REPLACE INTO v900_port_memory (port, subsystem, script_file, status, last_verified)
            VALUES (?, ?, ?, ?, ?)
        """, (port, name, script, status, now))
    conn.commit()
    rows = conn.execute("SELECT port, subsystem, status FROM v900_port_memory ORDER BY port").fetchall()
    conn.close()
    return rows

if __name__ == "__main__":
    rows = sync_memory()
    for r in rows:
        print(f"[:{r[0]}] {r[1]:36s} -> {r[2]}")
