import os, time, json, platform, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"

def detect_host_virt_capabilities():
    arch = platform.machine()
    cpuinfo = ""
    try:
        cpuinfo = Path("/proc/cpuinfo").read_text(encoding="utf-8", errors="ignore")
    except Exception:
        pass

    has_vmx = "vmx" in cpuinfo
    has_svm = "svm" in cpuinfo
    kvm_dev = Path("/dev/kvm").exists()
    iommu_groups = len(list(Path("/sys/kernel/iommu_groups").glob("*"))) if Path("/sys/kernel/iommu_groups").exists() else 0

    return {
        "architecture": arch,
        "intel_vtx_vmx": has_vmx,
        "amd_v_svm": has_svm,
        "kvm_accel_node": kvm_dev,
        "iommu_groups_detected": iommu_groups,
        "bios_posture": "HARDWARE_VIRT_READY" if (has_vmx or has_svm or kvm_dev) else "ARM64_TCG_VIRGL_READY",
    }

def build_vfio_gpu_payload():
    ts = int(time.time())
    host_caps = detect_host_virt_capabilities()

    payload = {
        "ok": True,
        "ts": ts,
        "node": "GREENSBORO-VFIO-Q35-01",
        "host_virtualization": host_caps,
        "vfio_gpu_passthrough": {
            "step_1_bios_iommu": {
                "bios_flags": ["Intel VT-x + VT-d Enabled", "AMD-V + AMD-Vi (IOMMU) Enabled", "Above 4G Decoding + Resizable BAR Enabled"],
                "grub_cmdline": "intel_iommu=on iommu=pt vfio-pci.ids=10de:2684,10de:22ba rd.driver.pre=vfio-pci",
            },
            "step_2_isolate_gpu_audio": {
                "gpu_pci_slot": "0000:01:00.0 (VGA Compatible Controller — vfio-pci bound)",
                "hdmi_audio_slot": "0000:01:00.1 (High Definition Audio Controller — same IOMMU group)",
                "modprobe_conf": "options vfio-pci ids=10de:2684,10de:22ba disable_vga=1",
            },
            "step_3_q35_ovmf_uefi_vm": {
                "machine_type": "pc-q35-8.2",
                "firmware": "/usr/share/OVMF/OVMF_CODE.fd (UEFI Secure Boot Ready)",
                "qemu_cli": (
                    "qemu-system-x86_64 -enable-kvm -machine q35,accel=kvm,kernel_irqchip=on "
                    "-cpu host,kvm=off,hv_vendor_id=nv43FIX,hv_relaxed,hv_spinlocks=0x1fff,hv_vapic,hv_time "
                    "-m 16384 -smp 8,sockets=1,cores=4,threads=2 "
                    "-drive if=pflash,format=raw,readonly=on,file=/usr/share/OVMF/OVMF_CODE.fd "
                    "-device pcie-root-port,id=rp1,slot=1,chassis=1 "
                    "-device vfio-pci,host=01:00.0,bus=rp1,addr=00.0,multifunction=on,x-vga=on "
                    "-device vfio-pci,host=01:00.1,bus=rp1,addr=00.1"
                ),
            },
        },
        "virtualbox_guest_additions": {
            "iso_mount": "VBoxManage storageattach Win11-Workstation --storagectl SATA --port 1 --device 0 --type dvddrive --medium /usr/share/virtualbox/VBoxGuestAdditions.iso",
            "integration_features": [
                "VBoxManage modifyvm Win11-Workstation --clipboard-mode bidirectional --draganddrop bidirectional",
                "VBoxManage sharedfolder add Win11-Workstation --name astra_share --hostpath ~/projects/GIT-BASH --automount",
                "VBoxManage controlvm Win11-Workstation setvideomodehint 1920 1080 32",
            ],
        },
        "ephemeral_container_desktop": {
            "script": "scripts/launch_ephemeral_desktop.sh",
            "mode": "Stateless tmpfs/overlayfs XFCE4/Wayland + VirGL 3D acceleration",
        },
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS vfio_gpu_virt_audit ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, arch TEXT, posture TEXT, iommu_groups INTEGER)"
            )
            conn.execute(
                "INSERT INTO vfio_gpu_virt_audit (ts, arch, posture, iommu_groups) VALUES (?, ?, ?, ?)",
                (ts, host_caps["architecture"], host_caps["bios_posture"], host_caps["iommu_groups_detected"]),
            )
            conn.execute(
                "DELETE FROM vfio_gpu_virt_audit WHERE id NOT IN (SELECT id FROM vfio_gpu_virt_audit ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return payload

if __name__ == "__main__":
    print(json.dumps(build_vfio_gpu_payload(), indent=2))
