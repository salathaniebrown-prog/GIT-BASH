#!/usr/bin/env bash
set -euo pipefail

DISK="${1:-/dev/sdb}"
VG="${2:-vg_ai_data}"
LV="${3:-/dev/vg_ai_data/lv_models}"
MODE="${4:---dry-run}"

echo "[*] Scanning block devices & unallocated space..."
lsblk -o NAME,SIZE,FSTYPE,TYPE,MOUNTPOINT "$DISK" 2>/dev/null || lsblk -o NAME,SIZE,FSTYPE,TYPE,MOUNTPOINT

FS_TYPE=$(blkid -o value -s TYPE "$LV" 2>/dev/null || echo "xfs")
GROW_CMD="xfs_growfs $LV"
[ "$FS_TYPE" = "ext4" ] && GROW_CMD="resize2fs $LV"

if [ "$MODE" != "--execute" ]; then
  echo "[DRY-RUN] Would execute:"
  echo "  pvcreate $DISK"
  echo "  vgextend $VG $DISK"
  echo "  lvextend -l +100%FREE $LV"
  echo "  $GROW_CMD"
  exit 0
fi

pvcreate "$DISK"
vgextend "$VG" "$DISK"
lvextend -l +100%FREE "$LV"
eval "$GROW_CMD"
df -h "$LV"
