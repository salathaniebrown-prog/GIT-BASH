import os
import gc
import time
import math
import sqlite3
import hashlib

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")

def init_active_directory():
    conn = sqlite3.connect(DB_PATH, timeout=2.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS termux_active_directory (
            sam_account TEXT PRIMARY KEY,
            dn TEXT,
            ou TEXT,
            role TEXT,
            status TEXT
        )
    """)
    seed_objects = [
        ("ASTRA-DC01$", "CN=ASTRA-DC01,OU=DomainControllers,DC=ASTRA,DC=LOCAL", "DomainControllers", "Primary AD Domain Controller", "ONLINE"),
        ("NASA-EXEC-PC01$", "CN=NASA-EXEC-PC01,OU=ComputeNodes,DC=ASTRA,DC=LOCAL", "ComputeNodes", "Ryzen 9 7900X / i9-14900K + RTX 5090", "BOUND"),
        ("HPE-SBC2-EL4000$", "CN=HPE-SBC2-EL4000,OU=SpaceborneEdge,DC=ASTRA,DC=LOCAL", "SpaceborneEdge", "ISS Spaceborne-2 Edgeline EL4000", "ONLINE"),
        ("HPE-SBC2-DL360$", "CN=HPE-SBC2-DL360,OU=SpaceborneEdge,DC=ASTRA,DC=LOCAL", "SpaceborneEdge", "ISS Spaceborne-2 ProLiant DL360 Warm-Spare", "STANDBY_HOT"),
        ("svc_mesh_8321", "CN=svc_mesh_8321,OU=ServiceAccounts,DC=ASTRA,DC=LOCAL", "ServiceAccounts", "5D Spatial Cockpit & Telemetry Principal", "ACTIVE")
    ]
    for row in seed_objects:
        conn.execute("INSERT OR IGNORE INTO termux_active_directory VALUES (?, ?, ?, ?, ?)", row)
    conn.commit()
    rows = conn.execute("SELECT sam_account, ou, role, status FROM termux_active_directory").fetchall()
    conn.close()
    return [{"sam": r[0], "ou": r[1], "role": r[2], "status": r[3]} for r in rows]

def run_ram_decrease_method():
    before_avail_kb = 0
    total_kb = 1
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    total_kb = max(1, int(line.split()[1]))
                elif line.startswith("MemAvailable:"):
                    before_avail_kb = int(line.split()[1])
    except Exception:
        pass

    collected = gc.collect(2)
    try:
        conn = sqlite3.connect(DB_PATH, timeout=2.0)
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        conn.execute("PRAGMA shrink_memory;")
        conn.close()
    except Exception:
        pass

    after_avail_kb = before_avail_kb
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    after_avail_kb = int(line.split()[1])
    except Exception:
        pass

    used_pct = round(100.0 * (1.0 - (after_avail_kb / float(total_kb))), 2)
    reclaimed_mb = round(max(0.0, (after_avail_kb - before_avail_kb) / 1024.0), 2)
    return {
        "method": "GC_GEN2 + SQLITE_WAL_TRUNCATE + SHRINK_MEMORY",
        "gc_objects_freed": collected,
        "reclaimed_mb": reclaimed_mb,
        "ram_used_pct": used_pct,
        "avail_mb": round(after_avail_kb / 1024.0, 1)
    }

def get_nasa_pc_and_sbc2_payload():
    t = time.time()
    ad_objects = init_active_directory()
    ram_opt = run_ram_decrease_method()

    hardware_nodes = [
        {
            "node": "NASA-EXECUTIONER-AMD",
            "cpu": "AMD Ryzen 9 7900X (12C/24T, 5.6GHz Boost)",
            "gpu": "NVIDIA GeForce RTX 5090 (32GB GDDR7) + RTX 4090 (24GB GDDR6X)",
            "ram_ddr5": "128GB DDR5-6000 ECC/EXPO Parallel Pool",
            "aero_fan_rpm": int(2450 + 280 * math.sin(t / 15.0)),
            "cfm_airflow": round(168.4 + 12.2 * math.sin(t / 15.0), 1),
            "temp_c": round(46.2 + 2.8 * math.cos(t / 20.0), 1)
        },
        {
            "node": "NASA-EXECUTIONER-INTEL",
            "cpu": "Intel Core i9-14900K (24C/32T, 6.0GHz Thermal Velocity)",
            "gpu": "NVIDIA GeForce RTX 5090 (32GB GDDR7)",
            "ram_ddr5": "64GB DDR5-7200 Low-Latency Tensor Buffer",
            "aero_fan_rpm": int(2620 + 310 * math.cos(t / 15.0)),
            "cfm_airflow": round(174.9 + 14.0 * math.cos(t / 15.0), 1),
            "temp_c": round(49.5 + 3.1 * math.sin(t / 20.0), 1)
        },
        {
            "node": "HPE-SPACEBORNE-2-ISS",
            "cpu": "HPE Edgeline EL4000 + ProLiant DL360 (Dual Xeon Scalable)",
            "gpu": "NVIDIA T4 / A100 Edge Inference + KIOXIA NVMe RAID",
            "ram_ddr5": "128GB DDR5 ECC Radiation-Mitigated Memory",
            "aero_fan_rpm": int(6800 + 420 * math.sin(t / 10.0)),
            "cfm_airflow": round(215.0 + 18.5 * math.sin(t / 10.0), 1),
            "temp_c": round(34.8 + 1.4 * math.cos(t / 25.0), 1)
        }
    ]

    sig = hashlib.sha256(f"{t:.0f}|{ram_opt['ram_used_pct']}".encode()).hexdigest()[:16]
    return {
        "version": "v1102",
        "domain": "ASTRA.LOCAL",
        "audit_sig": sig,
        "active_directory": ad_objects,
        "hardware_analysis": hardware_nodes,
        "ram_decrease": ram_opt
    }
