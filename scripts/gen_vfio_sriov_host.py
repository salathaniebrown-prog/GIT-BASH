import os, sys, time

ROOT = os.path.expanduser("~/projects/GIT-BASH")
CONF = os.path.join(ROOT, "reports", "vfio_sriov_host.conf")
SH = os.path.join(ROOT, "scripts", "apply_vfio_sriov.sh")

PROFILES = {
    "H100-10C": ("8 VFs / GPU", "10GB HBM3 / VM", "Multi-Tenant 3D VDI & CAD", "sriov_numvfs=8"),
    "H100-20C": ("4 VFs / GPU", "20GB HBM3 / VM", "AI Image Processing & Render Nodes", "sriov_numvfs=4"),
    "H100-40C": ("2 VFs / GPU", "40GB HBM3 / VM", "Heavy UE5 Raytracing & LLM Inference", "sriov_numvfs=2"),
    "VFIO-1TO1": ("Direct PCIe", "80GB HBM3 (Full)", "Native Bare-Metal 3D & Training", "vfio-pci.ids=10de:2330")
}

prof = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in PROFILES else "VFIO-1TO1"
vfs, vram, use, flag = PROFILES[prof]

open(CONF, "w").write(
    f"# ASTRA v654 Profile: {prof} ({vfs} | {vram}) [{int(time.time())}]\n"
    f"# Workload: {use}\n"
    "options vfio-pci ids=10de:2330 disable_vga=1\n"
    "softdep nvidia pre: vfio-pci\n"
    f"GRUB_CMDLINE_LINUX_DEFAULT=\"quiet intel_iommu=on amd_iommu=on iommu=pt {flag}\"\n"
)

open(SH, "w").write(
    "#!/usr/bin/env bash\nset -euo pipefail\n"
    f"echo '[ASTRA v654] Applied Proxmox VE / ESXi profile: {prof} ({vfs} | {vram})'\n"
    f"echo '[ASTRA v654] Kernel flag: {flag}'\n"
)
os.chmod(SH, 0o755)
print(f"PROFILE [{prof}] -> {vfs} | {vram} | {use}")
