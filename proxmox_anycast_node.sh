#!/usr/bin/env bash
set -euo pipefail

# v813 Proxmox KVM / VPS PoP WireGuard + FRR BGP ECMP Bootstrap
WG_IF="wg-astra"
WG_ADDR="${WG_ADDR:-10.88.0.2/24}"
PEER_PUBKEY="${PEER_PUBKEY:-REPLACE_WITH_CORE_WG_PUBKEY}"
PEER_ENDPOINT="${PEER_ENDPOINT:-REPLACE_WITH_CORE_ENDPOINT:51820}"
LOCAL_ASN="${LOCAL_ASN:-65012}"
CORE_ASN="${CORE_ASN:-65001}"

# 1. Commodity hardware & KVM virtio-net kernel optimization
cat << 'SYSCTL' > /etc/sysctl.d/99-astra-anycast.conf
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
net.ipv4.ip_forward = 1
net.ipv4.fib_multipath_hash_policy = 1
net.core.rmem_max = 67108864
net.core.wmem_max = 67108864
net.ipv4.tcp_rmem = 4096 87380 67108864
net.ipv4.tcp_wmem = 4096 65536 67108864
net.core.netdev_max_backlog = 16384
SYSCTL
sysctl --system >/dev/null

# 2. WireGuard mesh interface to Sovereign Core (:8088 / :8426)
mkdir -p /etc/wireguard
[ -f /etc/wireguard/private.key ] || wg genkey | tee /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key
chmod 600 /etc/wireguard/private.key

cat << WG > /etc/wireguard/${WG_IF}.conf
[Interface]
Address = ${WG_ADDR}
PrivateKey = $(cat /etc/wireguard/private.key)
MTU = 1420

[Peer]
PublicKey = ${PEER_PUBKEY}
Endpoint = ${PEER_ENDPOINT}
AllowedIPs = 10.88.0.0/24, 172.28.0.0/16
PersistentKeepalive = 15
WG

systemctl enable --now wg-quick@${WG_IF} 2>/dev/null || wg-quick up ${WG_IF}

# 3. FRRouting BGP Anycast + ECMP multipath config (if frr is installed)
if command -v vtysh >/dev/null 2>&1; then
  cat << FRR > /etc/frr/frr.conf
frr defaults traditional
hostname $(hostname)
router bgp ${LOCAL_ASN}
 bgp router-id ${WG_ADDR%/*}
 bgp bestpath as-path multipath-relax
 maximum-paths 8
 neighbor 10.88.0.1 remote-as ${CORE_ASN}
 neighbor 10.88.0.1 timers 3 9
 !
 address-family ipv4 unicast
  network 172.28.88.0/24
  neighbor 10.88.0.1 soft-reconfiguration inbound
 exit-address-family
line vty
FRR
  systemctl restart frr
fi

echo "NODE_PUBKEY: $(cat /etc/wireguard/public.key)"
echo "READY: Forwarding Anycast PoP -> 10.88.0.1:8088 & 10.88.0.1:8426"
