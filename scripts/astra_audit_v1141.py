#!/usr/bin/env python3
import os, shutil, socket, sqlite3
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH"
DB = BASE / "astra_datalab.db"
MODS = [
    "mcp-servers/vm_mesh_evpn_v1121.py",
    "mcp-servers/vm_mesh_rpc_v1122.py",
    "mcp-servers/fabric_tor_eor_v1123.py",
    "mcp-servers/storage_lvm_prism_v1124.py",
    "mcp-servers/event_sdwan_orch_v1125.py",
    "mcp-servers/webhook_remediate_v1126.py",
    "scripts/astra_crash_shield_v1127.py",
    "scripts/backup_retention_guard_v1129.py",
    "mcp-servers/auto_cache_engine_v1130.py",
    "mcp-servers/entra_cloud_sync_v1131.py",
    "mcp-servers/ansible_roles_cicd_v1132.py",
    "mcp-servers/render_preview_v1137.py",
    "mcp-servers/aap_dispatch_v1138.py",
    "mcp-servers/prom_metrics_v1140.py",
    "mcp-servers/rpc_http_probe_v1144.py",
    "mcp-servers/vm_mesh_hud_v1121.js",
    "mcp-servers/rpc_cors_bridge_v1143.py",
]

free_mb = shutil.disk_usage(Path.home()).free // (1024 * 1024)
db_mb = round(DB.stat().st_size / (1024 * 1024), 2) if DB.exists() else 0.0
ready = sum(1 for m in MODS if (BASE / m).exists())

print(f"=== ASTRA DATACENTER CONTROL AUDIT [PID={os.getpid()}] ===")
print(f"Modules Active : {ready}/{len(MODS)} (v1121 -> v1141)")
print(f"SQLite WAL DB  : {db_mb} MB (astra_datalab.db)")
print(f"Disk Headroom  : {free_mb} MB free")
if DB.exists():
    with sqlite3.connect(str(DB), timeout=10.0) as c:
        for tbl in ["vm_mesh_evpn_log", "ansible_fabric_audit", "aap_job_runs"]:
            exists = c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (tbl,)).fetchone()
            cnt = c.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0] if exists else 0
            print(f"Table {tbl:<22}: {cnt} receipts")

for prt in (8310, 8311):
    with socket.socket() as s:
        s.settimeout(0.2)
        st = "OPEN" if s.connect_ex(("127.0.0.1", prt)) == 0 else "STANDBY"
        print(f"Port {prt} Status      : {st}")
