import hashlib, json, random, time
from pathlib import Path

BASE = Path.home() / "projects/GIT-BASH/telemetry"
STATE_FILE = BASE / "sdn_zero_trust_policy.json"
SHADOW_LOG = BASE / "sdn_shadow_hits.jsonl"
MANIFEST_DIR = BASE / "sdn_manifests"
BASE.mkdir(parents=True, exist_ok=True)
MANIFEST_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_POLICY = {
    "mode": "SHADOW_MODELING",
    "zero_trust_baseline": "DEFAULT_DENY_INTRA_EPG_ISOLATED",
    "nsx_dfw_rules": [
        {"id": "DFW-1001", "src_sgt": "SGT-20-PROD", "dst_sgt": "SGT-10-CRYPTO-HSM", "proto": "TCP/8443-MTLS", "action": "ALLOW", "applied_to": "SG-CRYPTO-VNICS"},
        {"id": "DFW-1002", "src_sgt": "SGT-99-OOB", "dst_sgt": "SGT-ALL", "proto": "TCP/22-8335-TLS", "action": "ALLOW", "applied_to": "SG-OOB-BASTION"},
        {"id": "DFW-9999", "src_sgt": "ANY", "dst_sgt": "ANY", "proto": "ANY", "action": "DROP_LOG", "applied_to": "DISTRIBUTED_ALL"}
    ],
    "cisco_aci_epgs": [
        {"epg": "EPG-CRYPTO-LAB", "vlan": 4010, "sgt": "0x000A", "intra_epg_isolation": "ENFORCED", "contract": "CON-HSM-MTLS"},
        {"epg": "EPG-PROD-AI-NODES", "vlan": 4020, "sgt": "0x0014", "intra_epg_isolation": "ENFORCED", "contract": "CON-TELEMETRY-8335"},
        {"epg": "EPG-OOB-FABRIC", "vlan": 4099, "sgt": "0x0063", "intra_epg_isolation": "ENFORCED", "contract": "CON-OOB-MGMT"}
    ]
}

def load_policy():
    if not STATE_FILE.exists():
        STATE_FILE.write_text(json.dumps(DEFAULT_POLICY, indent=2), encoding="utf-8")
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return dict(DEFAULT_POLICY)

def export_declarative_manifests(pol):
    logged = "true" if pol["mode"] == "SHADOW_MODELING" else "false"
    default_act = "ALLOW" if pol["mode"] == "SHADOW_MODELING" else "DROP"

    tf_lines = [
        'resource "nsxt_policy_security_policy" "astra_zero_trust_dfw" {',
        '  display_name = "ASTRA-ZERO-TRUST-MICROSEG"',
        '  category     = "Application"',
        '  stateful     = true',
    ]
    for r in pol["nsx_dfw_rules"]:
        act = default_act if r["action"] == "DROP_LOG" else r["action"]
        tf_lines.extend([
            '  rule {',
            f'    display_name = "{r["id"]}-{r["src_sgt"]}-TO-{r["dst_sgt"]}"',
            f'    action       = "{act}"',
            f'    logged       = {logged}',
            f'    notes        = "proto={r["proto"]} applied_to={r["applied_to"]}"',
            '  }',
        ])
    tf_lines.append('}')
    tf_path = MANIFEST_DIR / "nsx_dfw_zero_trust.tf"
    tf_path.write_text("\n".join(tf_lines) + "\n", encoding="utf-8")

    aci_doc = {
        "fvTenant": {
            "attributes": {"name": "ASTRA-PROD-TENANT", "descr": f"Mode={pol['mode']}"},
            "children": [
                {
                    "fvAp": {
                        "attributes": {"name": "ASTRA-ZERO-TRUST-AP"},
                        "children": [
                            {
                                "fvAEPg": {
                                    "attributes": {
                                        "name": e["epg"],
                                        "pcEnfPref": "enforced" if e["intra_epg_isolation"] == "ENFORCED" else "unenforced",
                                        "annotation": f"vlan={e['vlan']};sgt={e['sgt']};contract={e['contract']}"
                                    }
                                }
                            }
                            for e in pol["cisco_aci_epgs"]
                        ]
                    }
                }
            ]
        }
    }
    aci_path = MANIFEST_DIR / "cisco_aci_sgt_policy.json"
    aci_path.write_text(json.dumps(aci_doc, indent=2), encoding="utf-8")
    return {
        "nsx_tf_sha": hashlib.sha256(tf_path.read_bytes()).hexdigest()[:12],
        "aci_json_sha": hashlib.sha256(aci_path.read_bytes()).hexdigest()[:12],
        "manifest_dir": str(MANIFEST_DIR)
    }

def toggle_sdn_mode():
    pol = load_policy()
    pol["mode"] = "ENFORCED_ZERO_TRUST" if pol.get("mode") == "SHADOW_MODELING" else "SHADOW_MODELING"
    STATE_FILE.write_text(json.dumps(pol, indent=2), encoding="utf-8")
    return get_sdn_telemetry()


def prune_shadow_log(keep=200):
    if not SHADOW_LOG.exists():
        return
    lines = [l for l in SHADOW_LOG.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
    if len(lines) > keep:
        SHADOW_LOG.write_text("\n".join(lines[-keep:]) + "\n", encoding="utf-8")

def get_sdn_bundle_payload():
    pol = load_policy()
    manifests = export_declarative_manifests(pol)
    tf_txt = (MANIFEST_DIR / "nsx_dfw_zero_trust.tf").read_text(encoding="utf-8")
    aci_txt = (MANIFEST_DIR / "cisco_aci_sgt_policy.json").read_text(encoding="utf-8")
    return {"manifests": manifests, "nsx_dfw_terraform": tf_txt, "cisco_aci_cobra_json": json.loads(aci_txt)}

def get_recent_shadow_diffs(limit=6):
    if not SHADOW_LOG.exists():
        return []
    lines = [l for l in SHADOW_LOG.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
    out = []
    for raw in lines[-limit:]:
        try:
            out.append(json.loads(raw))
        except Exception:
            pass
    return out

def get_sdn_telemetry():
    pol = load_policy()
    manifests = export_declarative_manifests(pol)
    flows = (
        ("SGT-20-PROD", "SGT-10-CRYPTO-HSM", 445, "DFW-9999"),
        ("SGT-20-PROD", "SGT-10-CRYPTO-HSM", 8443, "DFW-1001"),
        ("SGT-99-OOB", "SGT-20-PROD", 8335, "DFW-1002"),
        ("SGT-20-PROD", "SGT-99-OOB", 22, "DFW-9999"),
    )
    src, dst, port, rule = random.choice(flows)
    is_allow = rule in ("DFW-1001", "DFW-1002")
    verdict = "PERMIT_CONTRACT" if is_allow else ("SHADOW_WOULD_DROP" if pol["mode"] == "SHADOW_MODELING" else "DFW_ENFORCED_DROP")
    sample_flow = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "mode": pol["mode"],
        "src_sgt": src,
        "dst_sgt": dst,
        "port": port,
        "rule": rule,
        "verdict": verdict
    }
    with SHADOW_LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(sample_flow) + "\n")

    prune_shadow_log(200)
    recent = get_recent_shadow_diffs(6)
    shadow_would_drop = sum(1 for x in recent if x.get("verdict") == "SHADOW_WOULD_DROP")
    blocked_east_west = sum(1 for x in recent if x.get("verdict") == "DFW_ENFORCED_DROP")
    out = {
        "ts": sample_flow["ts"],
        "enforcement_mode": pol["mode"],
        "nsx_dfw_rule_count": len(pol["nsx_dfw_rules"]),
        "aci_epg_sgt_count": len(pol["cisco_aci_epgs"]),
        "shadow_would_drop": shadow_would_drop,
        "enforced_drops": blocked_east_west,
        "manifests": manifests,
        "recent_diffs": recent,
        "policy": pol
    }
    out["sdn_policy_sha256"] = hashlib.sha256(json.dumps(pol, sort_keys=True).encode()).hexdigest()[:16]
    return out

if __name__ == "__main__":
    print(json.dumps(get_sdn_telemetry(), indent=2))
