import time, json, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
BLUEPRINT_DIR = BASE / "infra_blueprints"
DB_PATH = BASE / "astra_datalab.db"

def build_egpu_error43_and_stream_payload():
    ts = int(time.time())

    ps1_script = """# Automated Windows Guest Fixer for NVIDIA Error 43 / Error 12 (eGPU.io & VFIO VMs)
# Run in Elevated PowerShell inside Windows 11 Guest VM
$ErrorActionPreference = 'Stop'
Write-Host "[*] Applying NVIDIA Error 43 & Dynamic P-State Registry Fixes..."
$nvClass = "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}"
Get-ChildItem $nvClass -ErrorAction SilentlyContinue | ForEach-Object {
    $desc = (Get-ItemProperty $_.PSPath -Name "DriverDesc" -ErrorAction SilentlyContinue).DriverDesc
    if ($desc -match "NVIDIA") {
        New-ItemProperty -Path $_.PSPath -Name "DisableDynamicPstate" -Value 1 -PropertyType DWord -Force | Out-Null
        New-ItemProperty -Path $_.PSPath -Name "RMHdcpKeyglobZero" -Value 1 -PropertyType DWord -Force | Out-Null
        New-ItemProperty -Path $_.PSPath -Name "EnableMsHybrid" -Value 1 -PropertyType DWord -Force | Out-Null
        Write-Host "[+] Patched Registry Key: $($_.PSChildName) ($desc)"
    }
}
# Resolve Error 12 / PCIe 64-bit MMIO Allocation & Enable MSI Interrupts
Get-PnpDevice -Class Display | Where-Object { $_.FriendlyName -match "NVIDIA" } | ForEach-Object {
    $msiPath = "HKLM:\\SYSTEM\\CurrentControlSet\\Enum\\$($_.InstanceId)\\Device Parameters\\Interrupt Management\\MessageSignaledInterruptProperties"
    New-Item -Path $msiPath -Force | Out-Null
    New-ItemProperty -Path $msiPath -Name "MSISupported" -Value 1 -PropertyType DWord -Force | Out-Null
    Write-Host "[+] Enabled MSI Interrupts for $($_.FriendlyName)"
}
pnputil /scan-devices | Out-Null
Write-Host "[OK] Error 43 / Error 12 Registry & MSI Patch Complete. Reboot Guest VM to finalize."
"""
    BLUEPRINT_DIR.mkdir(parents=True, exist_ok=True)
    (BLUEPRINT_DIR / "nvidia_error43_fixer.ps1").write_text(ps1_script, encoding="utf-8")

    payload = {
        "ok": True,
        "ts": ts,
        "node": "GREENSBORO-EGPU-STREAM-01",
        "egpu_interconnect_benchmarks": {
            "mcio_pcie5_x8": "128Gbps–256Gbps (Blackwell / Arc B580)",
            "oculink_pcie4_x4": "64Gbps (EXP GDC OCuP4V2 / Minisforum DEG1/DEG2)",
            "usb4_tb3_tb5": "32Gbps–40Gbps (USB4/TB3) | 80Gbps–120Gbps (Thunderbolt 5)",
            "stutter_workaround": "Keep lightweight CUDA context active to prevent OCuLink D3cold link sleep",
        },
        "hypervisor_signature_cloaking": {
            "qemu_cpu_flags": "-cpu host,kvm=off,-hypervisor,hv_vendor_id=GenuineIntel,hv_relaxed,hv_vapic,hv_spinlocks=0x1fff",
            "libvirt_xml_snippet": "<features><hyperv mode='custom'><vendor_id state='on' value='GenuineIntel'/></hyperv><kvm><hidden state='on'/></kvm><vmport state='off'/></features>",
        },
        "error_43_and_12_remediation": {
            "script_path": "infra_blueprints/nvidia_error43_fixer.ps1",
            "ps1_script": ps1_script,
            "error_43_causes": ["Hypervisor CPUID leaf 0x40000000 detected", "Missing multifunction='on' on VGA + HDMI Audio", "Missing <rom bar='on'/> or clean VBIOS"],
            "error_12_causes": ["32-bit PCI MMIO exhaustion -> Enable Above 4G Decoding & 64-bit MMIO (64GB)"],
        },
        "stream_and_codec_profiles": {
            "lan_ultra_240hz": {"resolution": "2560x1440", "fps_lock": 240, "bitrate_mbps": 120, "codec": "HEVC / H.265 10-bit 4:4:4 (Forced Hardware NVENC/NVDEC)"},
            "lan_4k_120hz": {"resolution": "3840x2160", "fps_lock": 120, "bitrate_mbps": 80, "codec": "HEVC / H.265 10-bit Hardware"},
            "wan_stable_60hz": {"resolution": "1920x1080", "fps_lock": 60, "bitrate_mbps": 25, "codec": "HEVC / H.265 Main10 (CBR + FEC)"},
            "parsec_config_params": "encoder_bitrate=80 | encoder_fps=120 | client_decoder_h265=1 | client_vsync=0 | encoder_min_qp=18",
        },
    }

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS egpu_stream_codec_audit ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, codec TEXT, status TEXT)"
            )
            conn.execute(
                "INSERT INTO egpu_stream_codec_audit (ts, codec, status) VALUES (?, ?, ?)",
                (ts, "HEVC_H265_10BIT_HW", "ERROR43_CLOAKED_STREAM_READY"),
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return payload

if __name__ == "__main__":
    print(json.dumps(build_egpu_error43_and_stream_payload(), indent=2))
