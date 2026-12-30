import os, time, json, sqlite3, subprocess
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"

def read_proc_mem_dstat():
    mem = {}
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            parts = line.split()
            if len(parts) >= 2:
                mem[parts[0].rstrip(":")] = int(parts[1])
    except Exception:
        pass

    vmstat = {}
    try:
        for line in Path("/proc/vmstat").read_text().splitlines():
            parts = line.split()
            if len(parts) == 2:
                vmstat[parts[0]] = int(parts[1])
    except Exception:
        pass

    total_mb = round(mem.get("MemTotal", 0) / 1024, 1)
    avail_mb = round(mem.get("MemAvailable", 0) / 1024, 1)
    used_mb = round(max(0.0, total_mb - avail_mb), 1)
    swap_total_mb = round(mem.get("SwapTotal", 0) / 1024, 1)
    swap_free_mb = round(mem.get("SwapFree", 0) / 1024, 1)

    return {
        "host_ram_total_mb": total_mb,
        "host_ram_used_mb": used_mb,
        "host_ram_avail_mb": avail_mb,
        "host_swap_used_mb": round(max(0.0, swap_total_mb - swap_free_mb), 1),
        "page_faults_minor": vmstat.get("pgfault", 0),
        "page_faults_major": vmstat.get("pgmajfault", 0),
        "pages_swapped_in": vmstat.get("pswpin", 0),
        "pages_swapped_out": vmstat.get("pswpout", 0),
        "loadavg_1m": round(os.getloadavg()[0], 2) if hasattr(os, "getloadavg") else 0.0,
    }

def build_proxmox_datacenter_state():
    ts = int(time.time())
    live_mem = read_proc_mem_dstat()

    state = {
        "ok": True,
        "ts": ts,
        "facility": "GREENSBORO-DC-ONPREM-02",
        "mmu_virtual_memory": {
            "paging_hierarchy": "4-Level (CR3 -> PML4 -> PDPT -> PD -> PT, 4KB/2MB HugePages)",
            "security_mitigations": ["NX/XD Bit Enforced", "ASLR Randomized", "KPTI Page-Table Isolation", "SMEP/SMAP Active"],
            "fragmentation_defense": "Non-contiguous physical frames mapped to contiguous guest virtual address space",
        },
        "compute_nodes": [
            {
                "node": "pve-epyc-node01.greensboro.local",
                "cpu": "AMD EPYC 7763 64-Core (128 Threads)",
                "ram_gb": 512,
                "ram_type": "DDR4-3200 ECC Octa-Channel",
                "network": "Dual 10Gbps SFP+ LACP Bond0 (VLAN Trunk + Corosync Ring0/Ring1)",
                "sr_iov": {"nic": "Intel X710 / Mellanox ConnectX-4 Lx", "vf_allocated": 16, "vf_total": 64, "iommu": "amd_iommu=on pt"},
            },
            {
                "node": "pve-epyc-node02.greensboro.local",
                "cpu": "AMD EPYC 7543P 32-Core (64 Threads)",
                "ram_gb": 512,
                "ram_type": "DDR4-3200 ECC Octa-Channel",
                "network": "Dual 10Gbps SFP+ LACP Bond0 + Dedicated ZFS Replication Link",
                "sr_iov": {"nic": "Mellanox ConnectX-4 Lx 10GbE", "vf_allocated": 12, "vf_total": 64, "iommu": "amd_iommu=on pt"},
            },
        ],
        "zfs_storage_pool": {
            "pool_name": "zpool-nvme-raidz2",
            "topology": "RAIDZ2 (6x 3.84TB Enterprise U.3 NVMe) + Mirrored Optane SLOG",
            "compression": "lz4",
            "ashift": 12,
            "volblocksize": "16K (tuned for QCOW2/ZVOL VM disks)",
            "arc_target_gb": 128,
            "aws_migration_status": "EBS/EC2 workloads consolidated on-prem with ZFS snapshot send/recv",
        },
        "memory_overcommit_policy": {
            "ksm_enabled": True,
            "ksm_pages_shared": 184320,
            "ksm_saved_gb": 46.8,
            "kvm_ballooning": "Dynamic min=4GB / max=64GB per VM via virtio_balloon",
            "host_swap_zram": "32GB zstd zram + NVMe swap fallback (vm.swappiness=10)",
        },
        "termux_live_htop_dstat": live_mem,
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS proxmox_mmu_telemetry ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, "
                "ram_used_mb REAL, ram_avail_mb REAL, pgfault INTEGER, load_1m REAL)"
            )
            conn.execute(
                "INSERT INTO proxmox_mmu_telemetry (ts, ram_used_mb, ram_avail_mb, pgfault, load_1m) "
                "VALUES (?, ?, ?, ?, ?)",
                (ts, live_mem["host_ram_used_mb"], live_mem["host_ram_avail_mb"], live_mem["page_faults_minor"], live_mem["loadavg_1m"]),
            )
            conn.execute(
                "DELETE FROM proxmox_mmu_telemetry WHERE id NOT IN ("
                "SELECT id FROM proxmox_mmu_telemetry ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return state

if __name__ == "__main__":
    print(json.dumps(build_proxmox_datacenter_state(), indent=2))
