#!/data/data/com.termux/files/usr/bin/bash
MASTER_IP="${1:-$(tailscale ip -4 2>/dev/null || ip route get 1.1.1.1 2>/dev/null | awk '{print $7; exit}')}"
MASTER_IP="${MASTER_IP:-localhost}"
echo "=== RUN THIS ON ANY SECONDARY LINUX / JETSON / TERMUX PEER ==="
echo "curl -s \"http://$MASTER_IP:8321/api/cluster_mesh?node=\$(hostname | tr '[:lower:]-' '[:upper:]_')&url=http://\$(hostname -I | awk '{print \$1}'):8321&role=REMOTE_EDGE_PEER&transport=LAN_TAILSCALE\""
