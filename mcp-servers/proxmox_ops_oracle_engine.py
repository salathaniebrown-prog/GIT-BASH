import os, time, json, shutil, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"
ALERT_EMAIL = "Salathaniebrown@gmail.com"

def get_live_storage_and_inodes():
    usage = shutil.disk_usage(str(Path.home()))
    total_gb = round(usage.total / (1024 ** 3), 2)
    used_gb = round(usage.used / (1024 ** 3), 2)
    free_gb = round(usage.free / (1024 ** 3), 2)
    pct = round((usage.used / usage.total) * 100, 1) if usage.total else 0.0

    inode_info = {"inodes_total": 0, "inodes_free": 0, "inodes_pct": 0.0}
    try:
        st = os.statvfs(str(Path.home()))
        if st.f_files > 0:
            used_i = st.f_files - st.f_ffree
            inode_info = {
                "inodes_total": st.f_files,
                "inodes_free": st.f_ffree,
                "inodes_pct": round((used_i / st.f_files) * 100, 2),
            }
    except Exception:
        pass

    return {
        "total_gb": total_gb,
        "used_gb": used_gb,
        "free_gb": free_gb,
        "used_pct": pct,
        "status": "CRITICAL_LOW_SPACE" if pct >= 92.0 else ("WARNING" if pct >= 82.0 else "NOMINAL"),
        **inode_info,
    }

def build_proxmox_oracle_ops():
    ts = int(time.time())
    storage = get_live_storage_and_inodes()

    payload = {
        "ok": True,
        "ts": ts,
        "node": "GREENSBORO-DC-OPS-01",
        "live_termux_storage": storage,
        "proxmox_storage_and_inodes": {
            "root_partition_expansion": [
                "lvremove /dev/pve/data  # Reclaim unused LVM-Thin pool when migrating to ZFS",
                "lvextend -l +100%FREE -r /dev/pve/root  # Online ext4/xfs resize",
            ],
            "inode_exhaustion_defense": {
                "symptom": "df -h shows free GB, but df -i shows 100% IUse (small orphaned session/spool/journal files)",
                "cleanup_cmds": [
                    "journalctl --vacuum-time=3d --vacuum-size=200M",
                    "find /var/spool /var/tmp /tmp -type f -mtime +2 -delete",
                    "pvesm set local-zfs --content images,rootdir,vztmpl,backup",
                ],
            },
            "zfs_vs_lvm_thin": "ZFS eliminates LVM-Thin metadata lockups, provides native snapshots, lz4 compression, and ARC caching",
        },
        "monitoring_and_smtp_alerts": {
            "prometheus_pve_exporter": {
                "exporter_port": 9221,
                "scrape_target": "localhost:9221/pve?target=127.0.0.1&module=default",
                "pulse_dashboard": "Lightweight Proxmox multi-node real-time web monitor (port 7655) with release pinning & rollback fallback",
            },
            "postfix_smtp_routing": {
                "recipient": ALERT_EMAIL,
                "postfix_main_cf": "relayhost = [https://gmail.com]:587 | smtp_tls_security_level = encrypt",
                "alertmanager_matchers": [
                    {"match": {"severity": "critical", "alertname": "ProxmoxStorageOrInodeFull"}, "receiver": "email-ops"},
                    {"match": {"category": "backup_or_zfs_scrub"}, "receiver": "email-ops"},
                ],
            },
        },
        "oracle_database_upgrade_vectors": {
            "autoupgrade_zero_touch": {
                "phases": ["java -jar autoupgrade.jar -config dc_upgrade.cfg -mode analyze", "java -jar autoupgrade.jar -config dc_upgrade.cfg -mode deploy"],
                "sample_cfg": "upg1.source_home=/u01/app/oracle/product/19c/dbhome_1 | upg1.target_home=/u01/app/oracle/product/23ai/dbhome_1 | upg1.sid=ASTRADB",
            },
            "datapump_parallel_network_mode": {
                "command": "impdp system/***@TARGET_PDB network_link=SRC_19C_LINK parallel=8 schemas=ASTRA_CORE flashback_time=systimestamp transform=disable_archive_logging:y",
            },
            "sql_tuning_complexity_matrix": {
                "medium": "DBMS_STATS.GATHER_SCHEMA_STATS + SQL Plan Management (SPM) baseline capture prior to cutover",
                "higher": "SQL Tuning Advisor (DBMS_SQLTUNE) + Adaptive Cursor Sharing & PGA/SGA target rebalancing",
                "high": "Real Application Testing (RAT) workload capture/replay + GoldenGate continuous bi-directional sync vectors",
            },
        },
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS proxmox_ops_audit ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, "
                "free_gb REAL, used_pct REAL, status TEXT, alert_email TEXT)"
            )
            conn.execute(
                "INSERT INTO proxmox_ops_audit (ts, free_gb, used_pct, status, alert_email) VALUES (?, ?, ?, ?, ?)",
                (ts, storage["free_gb"], storage["used_pct"], storage["status"], ALERT_EMAIL),
            )
            conn.execute(
                "DELETE FROM proxmox_ops_audit WHERE id NOT IN (SELECT id FROM proxmox_ops_audit ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return payload

if __name__ == "__main__":
    print(json.dumps(build_proxmox_oracle_ops(), indent=2))
