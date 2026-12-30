#!/usr/bin/env bash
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
