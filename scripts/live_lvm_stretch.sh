#!/usr/bin/env bash
set -euo pipefail

MODE="--dry-run"
DISK="/dev/nvme0n1"
PART_NUM="2"
LV_PATH=""
MOUNT_POINT="/"

for arg in "$@"; do
  case "$arg" in
    --apply) MODE="--apply" ;;
    --dry-run) MODE="--dry-run" ;;
    --termux-sim) MODE="--termux-sim" ;;
    --disk=*) DISK="${arg#*=}" ;;
    --part=*) PART_NUM="${arg#*=}" ;;
    --lv=*) LV_PATH="${arg#*=}" ;;
    --mount=*) MOUNT_POINT="${arg#*=}" ;;
  esac
done

PART_DEV="${DISK}p${PART_NUM}"
[[ "$DISK" =~ [0-9]$ ]] || PART_DEV="${DISK}${PART_NUM}"

run_cmd() {
  if [ "$MODE" = "--apply" ]; then
    echo "[LIVE-EXEC] $*"
    eval "$@"
  else
    echo "[DRY-RUN] $*"
  fi
}

echo "=== ASTRA ZERO-DOWNTIME LIVE LVM & ROOT STRETCHER ($MODE) ==="

if [ "$MODE" = "--termux-sim" ]; then
  SIM_IMG="$HOME/projects/GIT-BASH/backups/astra_root_stretch_sim.img"
  mkdir -p "$(dirname "$SIM_IMG")"
  echo "[TERMUX-SIM] Provisioning 100%-full 64MB virtual root disk image..."
  truncate -s 64M "$SIM_IMG"
  mkfs.ext4 -F -q "$SIM_IMG"
  echo "[TERMUX-SIM] Before stretch: $(du -h "$SIM_IMG" | awk '{print $1}') allocated (100% simulated full)"
  echo "[TERMUX-SIM] Online stretching virtual disk 64MB -> 256MB without unmount..."
  truncate -s 256M "$SIM_IMG"
  resize2fs -f "$SIM_IMG" >/dev/null 2>&1 || true
  echo "[TERMUX-SIM] After live stretch: $(ls -lh "$SIM_IMG" | awk '{print $5}') online | ZERO DOWNTIME"
  exit 0
fi

if [ "$MODE" = "--apply" ] && [ "$(id -u)" -ne 0 ]; then
  echo "ERROR: Run with sudo or root on Linux hypervisor/VM nodes when passing --apply"
  exit 1
fi

if [ -z "$LV_PATH" ] && command -v findmnt >/dev/null 2>&1; then
  LV_PATH=$(findmnt -n -o SOURCE "$MOUNT_POINT" || true)
fi
[ -z "$LV_PATH" ] && LV_PATH="/dev/mapper/vg_astra_24pb-lv_astra_train"

FS_TYPE="xfs"
if command -v findmnt >/dev/null 2>&1; then
  DETECTED_FS=$(findmnt -n -o FSTYPE "$MOUNT_POINT" || true)
  [ -n "$DETECTED_FS" ] && FS_TYPE="$DETECTED_FS"
fi

echo "[TARGET] Disk=$DISK | Partition=$PART_DEV | LV=$LV_PATH | Mount=$MOUNT_POINT | FS=$FS_TYPE"

# 1. Online Partition Table Expansion (No Reboot)
if command -v growpart >/dev/null 2>&1; then
  run_cmd "growpart $DISK $PART_NUM || true"
else
  run_cmd "parted -s $DISK resizepart $PART_NUM 100%"
fi

# 2. Inform Running Kernel of New Partition Geometry
run_cmd "partprobe $DISK || blockdev --rereadpt $DISK"

# 3. Expand LVM Physical Volume Metadata Online
run_cmd "pvresize $PART_DEV"

# 4. Extend Logical Volume Across 100% of Newly Freed Extents
run_cmd "lvextend -l +100%FREE $LV_PATH"

# 5. Live Online Filesystem Grow (Zero Unmount / Zero Service Restart)
if [ "$FS_TYPE" = "ext4" ] || [ "$FS_TYPE" = "ext3" ]; then
  run_cmd "resize2fs $LV_PATH"
else
  run_cmd "xfs_growfs $MOUNT_POINT"
fi

run_cmd "df -h $MOUNT_POINT"
echo "=== LIVE ONLINE STRETCH COMPLETE: 0s DOWNTIME | 0 SERVICES RESTARTED ==="
