import asyncio
import hashlib
import socket
import time

OSI_LAYERS = {
    "L7_APPLICATION": {"protocols": "HTTPS/TLS1.3, JSON-RPC, MCP, Reverse-Proxy, Sovereign-DNS", "status": "ACTIVE"},
    "L6_PRESENTATION": {"protocols": "ML-DSA-65 + ECDSA Hybrid TLS Framing, UTF-8/JSON", "status": "ACTIVE"},
    "L5_SESSION": {"protocols": "Keep-Alive Multiplexing, 4s AbortController Guard", "status": "ACTIVE"},
    "L4_TRANSPORT": {"protocols": "TCP (Ports 8310-8398) + UDP High-Speed Telemetry (:8399)", "status": "ACTIVE"},
    "L3_NETWORK": {"protocols": "IPv4/IPv6 Dual-Stack, Subnets 10.88.1.0/24 & 10.88.2.0/24, NAT44", "status": "ACTIVE"},
    "L2_DATA_LINK": {"protocols": "L2/L3 Leaf-Spine Switch, VLAN 100/200, MAC CAM Table", "status": "ACTIVE"},
    "L1_PHYSICAL": {"protocols": "3,000 Gbps DWDM Optical Fiber + 30-Node Mesh Backplane", "status": "ACTIVE"},
}

SUBNETS = {
    "VLAN100_DC_ALPHA": {"cidr": "10.88.1.0/24", "gateway": "10.88.1.1", "site": "Greensboro-West"},
    "VLAN200_DC_BETA": {"cidr": "10.88.2.0/24", "gateway": "10.88.2.1", "site": "Piedmont-East"},
    "VLAN300_CRYPTO_HSM": {"cidr": "10.88.88.0/28", "gateway": "10.88.88.1", "site": "EAL6-Enclave"},
}

DNS_ZONE = {
    "alpha.vdc.astra": "10.88.1.10",
    "beta.vdc.astra": "10.88.2.10",
    "hsm.vault.astra": "10.88.88.2",
    "amm.crypto.astra": "10.88.88.8",
    "hud.cockpit.astra": "127.0.0.1",
}

FIREWALL_RULES = [
    {"id": "FW-01", "action": "ALLOW", "proto": "TCP", "dst_port": "8310-8398", "zone": "LOOPBACK/MESH"},
    {"id": "FW-02", "action": "ALLOW", "proto": "UDP", "dst_port": "8399", "zone": "TELEMETRY-STREAM"},
    {"id": "FW-03", "action": "ALLOW", "proto": "HTTPS", "dst_port": "443/8443", "zone": "PROXY-TLS"},
    {"id": "FW-04", "action": "DENY", "proto": "ANY", "dst_port": "*", "zone": "UNTRUSTED-WAN"},
]

NAT_TABLE = [
    {"inside_local": "10.88.1.10:8374", "inside_global": "127.0.0.1:8374", "proto": "TCP", "state": "ESTABLISHED"},
    {"inside_local": "10.88.88.8:8382", "inside_global": "127.0.0.1:8382", "proto": "TCP", "state": "ESTABLISHED"},
    {"inside_local": "10.88.2.10:8399", "inside_global": "127.0.0.1:8399", "proto": "UDP", "state": "ACTIVE"},
]

SWITCH_MAC_TABLE = [
    {"mac": "02:AA:88:01:00:01", "vlan": 100, "port": "Eth1/1-DWDM", "ip": "10.88.1.10"},
    {"mac": "02:BB:88:02:00:02", "vlan": 200, "port": "Eth1/2-DWDM", "ip": "10.88.2.10"},
    {"mac": "02:CC:88:88:00:08", "vlan": 300, "port": "Eth1/8-HSM", "ip": "10.88.88.8"},
]

PACKET_STATS = {"tcp_rx": 0, "udp_rx": 0, "proxy_routed": 0, "fw_dropped": 0, "bytes_total": 0}

def record_packet(proto, size_bytes, proxy=False):
    PACKET_STATS["bytes_total"] += size_bytes
    if proto == "TCP":
        PACKET_STATS["tcp_rx"] += 1
    elif proto == "UDP":
        PACKET_STATS["udp_rx"] += 1
    if proxy:
        PACKET_STATS["proxy_routed"] += 1

def resolve_dns(host):
    clean = host.strip().lower()
    return {"query": clean, "a_record": DNS_ZONE.get(clean, "NXDOMAIN"), "ttl": 60}

class UDPTwinProtocol(asyncio.DatagramProtocol):
    def connection_made(self, transport):
        self.transport = transport

    def datagram_received(self, data, addr):
        record_packet("UDP", len(data))
        ack = f"UDP-ACK|{len(data)}B|ts={round(time.time(), 3)}".encode("utf-8")
        self.transport.sendto(ack, addr)

async def start_udp_telemetry(port=8399):
    loop = asyncio.get_running_loop()
    transport, _ = await loop.create_datagram_endpoint(
        lambda: UDPTwinProtocol(),
        local_addr=("0.0.0.0", port),
        reuse_address=True
    )
    print(f"[ONLINE] UDP-PACKETS -> 0.0.0.0:{port}", flush=True)
    return transport

def get_network_fabric_state():
    return {
        "version": "v759-OSI-FABRIC",
        "osi_7_layers": OSI_LAYERS,
        "subnets": SUBNETS,
        "dns_zone": DNS_ZONE,
        "firewall_acls": FIREWALL_RULES,
        "nat_translations": NAT_TABLE,
        "switch_cam_table": SWITCH_MAC_TABLE,
        "packet_counters": PACKET_STATS,
        "https_security": "HSTS + CSP + TLS1.3-Hybrid-Ready",
        "ts": round(time.time(), 3),
    }
