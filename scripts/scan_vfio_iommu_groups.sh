#!/usr/bin/env bash
set -euo pipefail
echo "=== VFIO IOMMU GROUP & GPU PCI ID SCANNER ==="
if [ ! -d /sys/kernel/iommu_groups ]; then
  echo "[!] /sys/kernel/iommu_groups not exposed (Android/Termux or IOMMU off in BIOS/GRUB)."
  echo "[*] Reference GRUB flag: intel_iommu=on iommu=pt  OR  amd_iommu=on iommu=pt"
  exit 0
fi
for g in $(find /sys/kernel/iommu_groups -maxdepth 1 -mindepth 1 | sort -V); do
  echo "IOMMU Group ${g##*/}:"
  for d in "$g"/devices/*; do
    bdf="${d##*/}"
    ids=$(lspci -nns "$bdf" 2>/dev/null || echo "$bdf")
    echo "  $ids"
  done
done
