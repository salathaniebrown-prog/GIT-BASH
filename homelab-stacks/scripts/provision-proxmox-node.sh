#!/usr/bin/env bash
set -euo pipefail

cat <<'SYSCTL' > /etc/sysctl.d/99-lab-max-perf.conf
vm.swappiness=1
vm.vfs_cache_pressure=50
vm.max_map_count=262144
fs.inotify.max_user_watches=1048576
fs.inotify.max_user_instances=8192
net.core.default_qdisc=fq
net.ipv4.tcp_congestion_control=bbr
net.ipv4.ip_forward=1
net.ipv6.conf.all.forwarding=1
SYSCTL
sysctl --system >/dev/null

for gov in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
  [ -f "$gov" ] && echo "performance" > "$gov" 2>/dev/null || true
done

dmidecode -t memory 2>/dev/null | grep -E "Speed:|Configured Memory Speed:" | sort -u || true

if command -v pct >/dev/null 2>&1 && ! pct status 105 >/dev/null 2>&1; then
  pct create 105 docker.io/louislam/uptime-kuma:latest \
    --hostname uptime-kuma --ostype other --rootfs local-zfs:8 \
    --memory 512 --cores 1 --net0 name=eth0,bridge=vmbr0,ip=dhcp \
    --unprivileged 1 --onboot 1
  pct start 105
fi

if command -v docker >/dev/null 2>&1; then
  for stack in dockge network media photos; do
    docker compose -f "/opt/homelab-stacks/${stack}/compose.yaml" up -d
  done
  docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
fi
