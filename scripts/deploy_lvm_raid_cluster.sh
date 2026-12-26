#!/usr/bin/env bash
set -euo pipefail

MODE="--dry-run"
AUTO_NVME=0

for arg in "$@"; do
  case "$arg" in
    --apply) MODE="--apply" ;;
    --dry-run) MODE="--dry-run" ;;
    --auto-nvme) AUTO_NVME=1 ;;
  esac
done

RAID_DEV="/dev/md0"
VG_NAME="vg_astra_24pb"
DISKS=("/dev/nvme0n1" "/dev/nvme1n1" "/dev/nvme2n1" "/dev/nvme3n1")

if [ "$AUTO_NVME" -eq 1 ]; then
  mapfile -t DETECTED < <(
    lsblk -dn -o NAME,TYPE,MOUNTPOINT | awk '$2=="disk" && $1 ~ /^nvme/ && $3=="" {print "/dev/"$1}'
  )
  RAW_NVME=()
  for dev in "${DETECTED[@]}"; do
    HAS_PARTS=$(lsblk -n -o TYPE "$dev" | tail -n +2 | wc -l)
    if [ "$HAS_PARTS" -eq 0 ]; then
      RAW_NVME+=("$dev")
    fi
  done
  if [ "${#RAW_NVME[@]}" -ge 2 ]; then
    DISKS=("${RAW_NVME[@]}")
    echo "[AUTO-NVME] Discovered ${#DISKS[@]} unmounted raw drives: ${DISKS[*]}"
  else
    echo "[AUTO-NVME] Fewer than 2 unmounted raw NVMe drives found; using fallback list: ${DISKS[*]}"
  fi
fi

run_cmd() {
  if [ "$MODE" = "--apply" ]; then
    echo "[EXEC] $*"
    eval "$@"
  else
    echo "[DRY-RUN] $*"
  fi
}

echo "=== ASTRA 24PB UNIFIED LVM/RAID + KVM HYPERVISOR DEPLOY ($MODE | AUTO_NVME=$AUTO_NVME) ==="

if [ "$MODE" = "--apply" ] && [ "$(id -u)" -ne 0 ]; then
  echo "ERROR: Run with sudo or root when passing --apply"
  exit 1
fi

for d in "${DISKS[@]}"; do
  if [ "$MODE" = "--apply" ] && [ ! -b "$d" ]; then
    echo "ERROR: Block device $d not found."
    exit 1
  fi
done

run_cmd "apt-get update -y && apt-get install -y mdadm lvm2 xfsprogs qemu-kvm libvirt-daemon-system"

if [ ! -b "$RAID_DEV" ]; then
  run_cmd "mdadm --create --verbose $RAID_DEV --level=10 --raid-devices=${#DISKS[@]} ${DISKS[*]}"
  run_cmd "mdadm --detail --scan >> /etc/mdadm/mdadm.conf && update-initramfs -u"
fi

run_cmd "pvcreate -ff -y $RAID_DEV"
run_cmd "vgcreate $VG_NAME $RAID_DEV"

run_cmd "lvcreate -y -L 14P -n lv_astra_train $VG_NAME"
run_cmd "lvcreate -y -L 6P  -n lv_astra_infer $VG_NAME"
run_cmd "lvcreate -y -L 4P  -n lv_astra_wal   $VG_NAME"

run_cmd "mkfs.xfs -f /dev/$VG_NAME/lv_astra_train"
run_cmd "mkfs.xfs -f /dev/$VG_NAME/lv_astra_infer"
run_cmd "mkfs.ext4 -F /dev/$VG_NAME/lv_astra_wal"

for mnt in /mnt/astra_train /mnt/astra_infer /mnt/astra_wal; do
  run_cmd "mkdir -p $mnt"
done

run_cmd "mount /dev/$VG_NAME/lv_astra_train /mnt/astra_train"
run_cmd "mount /dev/$VG_NAME/lv_astra_infer /mnt/astra_infer"
run_cmd "mount /dev/$VG_NAME/lv_astra_wal   /mnt/astra_wal"

cat << 'SYSCTL' > "$PREFIX/tmp/99-astra-hypervisor.conf" 2>/dev/null || cat << 'SYSCTL' > /tmp/99-astra-hypervisor.conf
vm.nr_hugepages = 4096
vm.swappiness = 1
net.core.rmem_max = 134217728
net.core.wmem_max = 134217728
net.ipv4.tcp_congestion_control = bbr
SYSCTL

run_cmd "cp /tmp/99-astra-hypervisor.conf /etc/sysctl.d/99-astra-hypervisor.conf && sysctl --system"

if [ "$MODE" = "--apply" ]; then
  for lv in lv_astra_train lv_astra_infer lv_astra_wal; do
    MNT="/mnt/${lv#lv_}"
    UUID=$(blkid -s UUID -o value "/dev/$VG_NAME/$lv")
    grep -q "$UUID" /etc/fstab || echo "UUID=$UUID $MNT auto defaults,nofail 0 2" >> /etc/fstab
  done
fi

echo "=== DEPLOYMENT COMPLETE ($MODE) ==="
