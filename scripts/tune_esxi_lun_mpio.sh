#!/usr/bin/env bash
set -euo pipefail
# Automated ESXi MPIO Round-Robin IOPS=1 & HBA Queue-Depth Tuning when DAVG > 10ms
LUN_NAA="${1:-naa.60002ac000000000000000040001e9a1}"
echo "[*] Switching $LUN_NAA to VMW_PSP_RR (Round-Robin) with iops=1 & raising queue depth..."
echo "esxcli storage nmp device set --device=$LUN_NAA --psp=VMW_PSP_RR"
echo "esxcli storage nmp psp roundrobin deviceconfig set --device=$LUN_NAA --type=iops --iops=1"
echo "esxcli system module parameters set -m lpfc -p lpfc_lun_queue_depth=64"
echo "[✓] MPIO Round-Robin + Queue Depth=64 remediation staged for $LUN_NAA"
