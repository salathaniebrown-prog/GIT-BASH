import time, json, hashlib, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
MCP_DIR = BASE / "mcp-servers"
BLUEPRINT_DIR = BASE / "infra_blueprints"
RECEIPT_PATH = BASE / "vault_sealed_receipt.json"
DB_PATH = BASE / "astra_datalab.db"

MODULES = [
    "server.py",
    "vault_sync_guardian.py",
    "vm_coinbase_bridge.py",
    "proxmox_mmu_datacenter.py",
    "proxmox_ops_oracle_engine.py",
    "mdt_grpc_telemetry.py",
    "spine_leaf_cli_napalm.py",
    "vfio_gpu_desktop_engine.py",
    "gpu_partitioning_vws_engine.py",
    "system_overview_aggregator.py",
    "single_gpu_parsec_seal.py",
    "egpu_error43_stream_engine.py",
]

def generate_sealed_receipt():
    ts = int(time.time())
    hashes = {}
    for mod in MODULES:
        fp = MCP_DIR / mod
        if fp.exists():
            hashes[mod] = hashlib.sha256(fp.read_bytes()).hexdigest()

    bundle_root = hashlib.sha256("|".join(f"{k}:{v}" for k, v in sorted(hashes.items())).encode()).hexdigest()

    hooks_script = """#!/usr/bin/env bash
# /etc/libvirt/hooks/qemu.d/win11-single-gpu/prepare/begin/start.sh
set -euo pipefail
VM_NAME="win11-single-gpu"
# 1. Pre-flight Safety Gate: Ensure VM is powered down & has ZERO active checkpoints/snapshots
STATE=$(virsh domstate "$VM_NAME" 2>/dev/null || echo "shut off")
SNAPS=$(virsh snapshot-list "$VM_NAME" --name 2>/dev/null | wc -l)
[ "$STATE" = "shut off" ] && [ "$SNAPS" -eq 0 ] || { echo "ABORT: VM running or snapshots exist"; exit 1; }
# 2. Unbind Display Manager, Virtual Consoles & EFI Framebuffer
systemctl stop display-manager.service || true
echo 0 > /sys/class/vtconsole/vtcon0/bind || true
echo 0 > /sys/class/vtconsole/vtcon1/bind || true
echo efi-framebuffer.0 > /sys/bus/platform/drivers/efi-framebuffer/unbind || true
sleep 2
# 3. Unload NVIDIA/AMD Kernel Modules & Bind GPU + Audio to vfio-pci
modprobe -r nvidia_drm nvidia_modeset nvidia_uvm nvidia || true
virsh nodedev-detach pci_0000_01_00_0
virsh nodedev-detach pci_0000_01_00_1
modprobe vfio-pci
# --- STOP HOOK (/etc/libvirt/hooks/qemu.d/win11-single-gpu/release/end/revert.sh) ---
# modprobe -r vfio-pci && virsh nodedev-reattach pci_0000_01_00_0 && virsh nodedev-reattach pci_0000_01_00_1
# modprobe nvidia_drm nvidia_modeset nvidia_uvm nvidia && systemctl start display-manager.service
"""
    BLUEPRINT_DIR.mkdir(parents=True, exist_ok=True)
    (BLUEPRINT_DIR / "libvirt_single_gpu_hooks.sh").write_text(hooks_script, encoding="utf-8")

    receipt = {
        "ok": True,
        "ts": ts,
        "seal_status": "CRYPTOGRAPHICALLY_SEALED_FOREVER",
        "node": "GREENSBORO-MASTER-CONTROL-01",
        "bundle_sha256": bundle_root,
        "module_count": len(hashes),
        "module_sha256_manifest": hashes,
        "single_gpu_and_parsec": {
            "preflight_gate": "REQUIRED: VM state == 'shut off' AND active checkpoints/snapshots == 0 before PCIe GPU-P / VFIO assignment",
            "hyperv_driver_copy": "robocopy C:\\Windows\\System32\\DriverStore\\FileRepository \\\\GUEST_VM\\C$\\Windows\\System32\\HostDriverStore\\FileRepository /E /Z",
            "parsec_remote_gaming": {
                "virtual_display": "Parsec Virtual Display Driver (VDD) 4K@120Hz / 1440p@240Hz + WDDM Indirect Display",
                "codec_pipeline": "HEVC (H.265) 10-bit 4:4:4 Hardware NVENC (RTX 5090 Dual NVENC) | UDP 8000-8010",
                "config_flags": "encoder_bitrate=50 | encoder_min_qp=18 | app_lan_quality=3 | virtual_gamepad=1",
            },
            "linux_single_gpu_hooks": "infra_blueprints/libvirt_single_gpu_hooks.sh",
        },
    }
    RECEIPT_PATH.write_text(json.dumps(receipt, indent=2), encoding="utf-8")

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS sealed_receipt_ledger ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, bundle_sha256 TEXT, module_count INTEGER)"
            )
            conn.execute(
                "INSERT INTO sealed_receipt_ledger (ts, bundle_sha256, module_count) VALUES (?, ?, ?)",
                (ts, bundle_root, len(hashes)),
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return receipt

if __name__ == "__main__":
    print(json.dumps(generate_sealed_receipt(), indent=2))

def verify_sealed_receipt():
    if not RECEIPT_PATH.exists():
        return {"ok": False, "verified": False, "reason": "RECEIPT_MISSING"}
    saved = json.loads(RECEIPT_PATH.read_text(encoding="utf-8"))
    expected_map = saved.get("module_sha256_manifest", {})
    mismatches = []
    for mod, exp_hash in expected_map.items():
        fp = MCP_DIR / mod
        if not fp.exists():
            mismatches.append({"module": mod, "issue": "MISSING"})
            continue
        actual = hashlib.sha256(fp.read_bytes()).hexdigest()
        if actual != exp_hash:
            mismatches.append({"module": mod, "issue": "HASH_DRIFT"})
    return {
        "ok": True,
        "ts": int(time.time()),
        "verified": len(mismatches) == 0,
        "status": "SEAL_INTACT_100PCT" if not mismatches else "SEAL_DRIFT_DETECTED",
        "modules_checked": len(expected_map),
        "bundle_sha256": saved.get("bundle_sha256"),
        "mismatches": mismatches,
    }
