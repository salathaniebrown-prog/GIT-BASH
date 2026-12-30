import time, json, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"

def build_gpu_vws_payload():
    ts = int(time.time())
    payload = {
        "ok": True,
        "ts": ts,
        "seal": "PERMANENT_TERMUX_SEALED_FOREVER",
        "node": "GREENSBORO-AI-GPU-FABRIC-01",
        "accelerators": {
            "flagship_workstation": "NVIDIA GeForce RTX 5090 (Blackwell GB202 | 32GB GDDR7 | 21,760 CUDA | PCIe 5.0 x16 | ID 10de:2b85)",
            "datacenter_ai": "NVIDIA H200 SXM / B200 / L40S (48GB-141GB HBM3e/GDDR6 ECC | NVLink + MIG/vGPU)",
        },
        "vfio_pcie_passthrough": {
            "iommu_grub": "amd_iommu=on iommu=pt vfio-pci.ids=10de:2b85,10de:22e8 rd.driver.pre=vfio-pci",
            "rebar_4g": "BIOS: Above 4G Decoding = Enabled | Resizable BAR = Enabled | ACS Override = Downstream",
        },
        "microsoft_hyperv_gpup": {
            "powershell_steps": [
                "Get-VMHostPartitionableGpu | Format-List Name,ValidPartitionCounts,TotalVRAM",
                "Add-VMGpuPartitionAdapter -VMName 'ASTRA-WIN11-AI'",
                "Set-VMGpuPartitionAdapter -VMName 'ASTRA-WIN11-AI' -MinPartitionVRAM 8000000000 -MaxPartitionVRAM 16000000000 -OptimalPartitionVRAM 16000000000",
                "Set-VM -VMName 'ASTRA-WIN11-AI' -GuestControlledCacheTypes $true -LowMemoryMappedIoSpace 3GB -HighMemoryMappedIoSpace 32GB",
                "xcopy C:\\Windows\\System32\\DriverStore\\FileRepository\\nv* \\\\ASTRA-WIN11-AI\\C$\\Windows\\System32\\HostDriverStore\\FileRepository\\ /E /I /Y",
            ],
        },
        "vmware_esxi_vws_vcenter": {
            "esxi_vib_cli": [
                "esxcli system maintenanceMode set --enable true",
                "esxcli software vib install -v /vmfs/volumes/datastore1/NVIDIA-VMware_ESXi_8.0_Host_Driver.vib",
                "esxcli system maintenanceMode set --enable false && reboot",
                "nvidia-smi vgpu -q  # Verify vWS (RTX Virtual Workstation) profiles active",
            ],
            "vcenter_config": [
                "Host -> Configure -> Hardware -> Graphics -> Edit -> Shared Direct (Vendor shared passthrough graphics)",
                "VM -> Edit Settings -> Add New Device -> PCI Device -> NVIDIA GRID vGPU -> Profile: grid_rtx5090-16q (vWS)",
                "VM -> VM Options -> Advanced -> Configuration Parameters -> pciPassthru.use64bitMMIO = TRUE | pciPassthru.64bitMMIOSizeGB = 64",
            ],
        },
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS gpu_vws_sealed_ledger ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, seal TEXT, gpu_target TEXT)"
            )
            conn.execute(
                "INSERT INTO gpu_vws_sealed_ledger (ts, seal, gpu_target) VALUES (?, ?, ?)",
                (ts, "PERMANENT_TERMUX_SEALED_FOREVER", "RTX-5090_HYPERV-GPUP_ESXI-VWS"),
            )
            conn.execute(
                "DELETE FROM gpu_vws_sealed_ledger WHERE id NOT IN (SELECT id FROM gpu_vws_sealed_ledger ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return payload

if __name__ == "__main__":
    print(json.dumps(build_gpu_vws_payload(), indent=2))
