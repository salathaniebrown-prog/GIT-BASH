import time, json, socket
from pathlib import Path

def get_unified_system_overview():
    ts = int(time.time())
    summary = {
        "ok": True,
        "ts": ts,
        "node": "GREENSBORO-MASTER-CONTROL-01",
        "host": socket.gethostname(),
        "subsystems": {},
    }

    try:
        from vault_sync_guardian import MANIFEST_PATH, probe_mesh_ports
        m = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.exists() else {}
        ports = probe_mesh_ports()
        summary["subsystems"]["vault_guardian"] = {
            "posture": m.get("posture", "ACTIVE"),
            "key_fingerprint": m.get("key_fingerprint"),
            "merkle_root": (m.get("merkle_root") or "")[:16],
            "active_mesh_ports": len(ports),
        }
    except Exception as e:
        summary["subsystems"]["vault_guardian"] = {"error": str(e)[:80]}

    try:
        from vm_coinbase_bridge import get_bot_status
        b = get_bot_status()
        summary["subsystems"]["coinbase_vm_bot"] = {
            "guard_posture": b.get("guard_posture"),
            "sandbox_lock": b.get("sandbox_lock"),
            "max_order_usd": b.get("max_order_usd"),
            "credentials_loaded": b.get("credentials_loaded"),
        }
    except Exception as e:
        summary["subsystems"]["coinbase_vm_bot"] = {"error": str(e)[:80]}

    try:
        from proxmox_mmu_datacenter import read_proc_mem_dstat
        from proxmox_ops_oracle_engine import get_live_storage_and_inodes
        mem = read_proc_mem_dstat()
        st = get_live_storage_and_inodes()
        summary["subsystems"]["proxmox_mmu_ops"] = {
            "ram_used_mb": mem.get("host_ram_used_mb"),
            "ram_total_mb": mem.get("host_ram_total_mb"),
            "storage_free_gb": st.get("free_gb"),
            "storage_status": st.get("status"),
        }
    except Exception as e:
        summary["subsystems"]["proxmox_mmu_ops"] = {"error": str(e)[:80]}

    try:
        from mdt_grpc_telemetry import sample_top_processes
        p = sample_top_processes(1)
        summary["subsystems"]["mdt_grpc_htop"] = {
            "transport": "gRPC-Protobuf-MDT",
            "top_process": p[0] if p else None,
        }
    except Exception as e:
        summary["subsystems"]["mdt_grpc_htop"] = {"error": str(e)[:80]}

    try:
        from spine_leaf_cli_napalm import run_napalm_evpn_audit
        n = run_napalm_evpn_audit()
        summary["subsystems"]["evpn_vxlan_fabric"] = {
            "fabric": n.get("fabric"),
            "compliance": n.get("overall_compliance"),
            "devices_audited": n.get("devices_audited"),
            "live_lan_reachable": n.get("live_lan_reachable"),
        }
    except Exception as e:
        summary["subsystems"]["evpn_vxlan_fabric"] = {"error": str(e)[:80]}

    try:
        from vfio_gpu_desktop_engine import detect_host_virt_capabilities
        v = detect_host_virt_capabilities()
        summary["subsystems"]["vfio_gpu_q35"] = {
            "arch": v.get("architecture"),
            "bios_posture": v.get("bios_posture"),
            "iommu_groups": v.get("iommu_groups_detected"),
        }
    except Exception as e:
        summary["subsystems"]["vfio_gpu_q35"] = {"error": str(e)[:80]}

    return summary

if __name__ == "__main__":
    print(json.dumps(get_unified_system_overview(), indent=2))
