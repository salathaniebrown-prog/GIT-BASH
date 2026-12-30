import time, json, sqlite3
from pathlib import Path

BASE = Path.home() / "projects" / "GIT-BASH"
DB_PATH = BASE / "astra_datalab.db"
BLUEPRINT_DIR = BASE / "infra_blueprints"

def build_spine_leaf_cli_payload():
    ts = int(time.time())

    vendor_clis = {
        "cisco_nxos": {
            "platform": "Cisco Nexus 93180YC-FX3 (NX-OS 10.4)",
            "commit_safety": "checkpoint pre-fabric-upg -> configure terminal -> rollback running-config checkpoint pre-fabric-upg",
            "commands": [
                "hostname LEAF-01-NXOS",
                "feature ospf",
                "feature bgp",
                "feature lacp",
                "feature vpc",
                "vlan 10,20,30,99",
                "  name PROD-VM-FABRIC",
                "vpc domain 10",
                "  peer-switch",
                "  peer-keepalive destination 10.255.255.2 source 10.255.255.1",
                "interface port-channel10",
                "  description EPYC-SERVER-BOND0-TRUNK",
                "  switchport mode trunk",
                "  switchport trunk allowed vlan 10,20,30",
                "  vpc 10",
                "interface Ethernet1/1-2",
                "  channel-group 10 mode active",
                "  no shutdown",
            ],
        },
        "juniper_junos": {
            "platform": "Juniper QFX5120-48Y / EX4400 Virtual Chassis (Junos OS 23.4)",
            "navigation_modes": [
                "cli -> operational mode (user@switch>)",
                "configure (or configure exclusive / configure private) -> edit mode (user@switch#)",
                "edit interfaces xe-0/0/1 -> up / top -> show | compare -> commit check -> commit confirmed 5 -> commit",
            ],
            "commands": [
                "set system host-name LEAF-01-JUNOS",
                "set virtual-chassis preprovisioned",
                "set virtual-chassis member 0 role routing-engine serial-number SN-QFX-001",
                "set virtual-chassis member 1 role routing-engine serial-number SN-QFX-002",
                "set vlans PROD-VM vlan-id 10",
                "set vlans STORAGE-ZFS vlan-id 20",
                "set vlans MGMT-OOB vlan-id 99",
                "set chassis aggregated-devices ethernet device-count 16",
                "set interfaces ae10 aggregated-ether-options lacp active",
                "set interfaces ae10 unit 0 family ethernet-switching interface-mode trunk",
                "set interfaces ae10 unit 0 family ethernet-switching vlan members [ PROD-VM STORAGE-ZFS MGMT-OOB ]",
                "set interfaces xe-0/0/1 ether-options 802.3ad ae10",
                "set interfaces xe-1/0/1 ether-options 802.3ad ae10",
            ],
        },
        "arista_eos": {
            "platform": "Arista DCS-7050CX3-32S Spine / 7050SX3 Leaf (EOS 4.31)",
            "commit_safety": "configure session fabric-upg -> show session-config diffs -> commit timer 00:05:00",
            "commands": [
                "hostname SPINE-01-EOS",
                "vlan 10,20,30,99",
                "mlag configuration",
                "  domain-id SPINE-MLAG-01",
                "  local-interface Vlan4094",
                "  peer-address 10.255.254.2",
                "  peer-link Port-Channel1000",
                "interface Port-Channel10",
                "  description LEAF-DOWNLINK-MLAG",
                "  switchport mode trunk",
                "  switchport trunk allowed vlan 10,20,30,99",
                "  mlag 10",
                "interface Ethernet1-2",
                "  channel-group 10 mode active",
            ],
        },
    }

    napalm_script = (
        "from napalm import get_network_driver\n\n"
        "INVENTORY = [\n"
        "    {'driver': 'nxos', 'host': '10.88.1.11', 'user': 'netops', 'cfg': 'nxos_leaf01.cfg'},\n"
        "    {'driver': 'junos', 'host': '10.88.1.12', 'user': 'netops', 'cfg': 'junos_vc01.cfg'},\n"
        "    {'driver': 'eos', 'host': '10.88.1.13', 'user': 'netops', 'cfg': 'eos_spine01.cfg'},\n"
        "]\n\n"
        "def deploy_with_diff_guard(node, password, dry_run=True):\n"
        "    drv = get_network_driver(node['driver'])\n"
        "    with drv(hostname=node['host'], username=node['user'], password=password) as dev:\n"
        "        dev.load_merge_candidate(filename=node['cfg'])\n"
        "        diff = dev.compare_config()\n"
        "        if dry_run or not diff:\n"
        "            dev.discard_config()\n"
        "            return {'host': node['host'], 'status': 'DRY_RUN_DIFF_VERIFIED', 'diff': diff}\n"
        "        dev.commit_config()\n"
        "        return {'host': node['host'], 'status': 'COMMITTED', 'diff': diff}\n"
    )

    BLUEPRINT_DIR.mkdir(parents=True, exist_ok=True)
    (BLUEPRINT_DIR / "napalm_spine_leaf_deploy.py").write_text(napalm_script, encoding="utf-8")

    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=10)
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS network_fabric_cli_audit ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, vendors INTEGER, status TEXT)"
            )
            conn.execute(
                "INSERT INTO network_fabric_cli_audit (ts, vendors, status) VALUES (?, ?, ?)",
                (ts, len(vendor_clis), "SPINE_LEAF_NAPALM_READY"),
            )
            conn.execute(
                "DELETE FROM network_fabric_cli_audit WHERE id NOT IN ("
                "SELECT id FROM network_fabric_cli_audit ORDER BY id DESC LIMIT 500)"
            )
            conn.commit()
            conn.close()
        except Exception:
            pass

    return {
        "ok": True,
        "ts": ts,
        "fabric": "GREENSBORO-SPINE-LEAF-CLOS-01",
        "vendors": vendor_clis,
        "napalm_automation_script": "infra_blueprints/napalm_spine_leaf_deploy.py",
    }

if __name__ == "__main__":
    print(json.dumps(build_spine_leaf_cli_payload(), indent=2))
