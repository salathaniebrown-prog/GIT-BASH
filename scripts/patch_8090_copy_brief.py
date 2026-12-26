import os

p = os.path.expanduser("~/projects/GIT-BASH/mcp-servers/forensic_8090.py")
s = open(p).read()

helper = '''
def render_brief_copy_bar(days, sweeps, cfg, receipts):
    LT = chr(60)
    txt = (
        f"SALATHANIE ENTERPRISES // MIND OVER MACHINE — SEED INVESTOR BRIEF\\n"
        f"Sprint Window: JAN 1 – MAR 20, 2027 ({days} Days Remaining)\\n"
        f"Active Engine: {cfg.get('model')} @ {cfg.get('dc')} (ALWAYS HARD THINKING)\\n"
        f"Live Telemetry: 11/11 Ports Locked | 30/30 Mesh3D Nodes | {sweeps} Autonomous Sweeps | {len(receipts)} SHA-256 Receipts\\n"
        f"Q1 2027 Milestones: Jan 6 NC IDEA Webinar | Jan 19 Winston-Salem Session | Jan 25 $50K App Opens | Feb 22 Deadline | Mar 20 Launch\\n"
        f"Use of Funds: 45% Multi-GPU Compute & Robotics | 35% Low-Latency Telemetry | 20% Enterprise & NC Pilots"
    )
    return (
        f"{LT}div style='display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px'>"
        f"{LT}button onclick=\\"cpTxt('brief_copy_box',this)\\" style='background:#fbbf24;color:#020617;border:0;padding:5px 12px;border-radius:6px;font-weight:800;font-size:11px;cursor:pointer'>COPY BRIEF{LT}/button>"
        f"{LT}a href='/investor-brief.json' download='mind_over_machine_investor_brief.json' style='background:#0284c7;color:#fff;padding:5px 12px;border-radius:6px;text-decoration:none;font-weight:800;font-size:11px'>EXPORT JSON{LT}/a>"
        f"{LT}/div>"
        f"{LT}pre id='brief_copy_box' style='display:none'>{txt}{LT}/pre>"
    )

def render_demo_pack_ui(pack):
    LT = chr(60)
    vt = pack.get("verified_telemetry", {})
    txt = (
        f"MIND OVER MACHINE — PRIVATE INVESTOR DEMO PACKAGE\\n"
        f"Sprint: {pack.get('sprint_window')} | Source Exposure: {vt.get('source_exposure')}\\n"
        f"Verified Telemetry: {vt.get('patrol_sweeps')} Patrol Sweeps | {vt.get('merkle_receipts')} Merkle Receipts | {vt.get('ports_locked')} Ports Locked\\n"
        f"Funding Tracks: " + " | ".join(pack.get("nc_funding_targets", []))
    )
    return (
        f"{LT}div style='display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px'>"
        f"{LT}button onclick=\\"cpTxt('demo_copy_box',this)\\" style='background:#fbbf24;color:#020617;border:0;padding:6px 12px;border-radius:6px;font-weight:800;font-size:11px;cursor:pointer'>COPY BRIEF{LT}/button>"
        f"{LT}a href='/demo-pack.json' download='mind_over_machine_demo_pack.json' style='background:#0284c7;color:#fff;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:800;font-size:11px'>DOWNLOAD PRIVATE DEMO JSON{LT}/a>"
        f"{LT}/div>"
        f"{LT}pre id='demo_copy_box' style='display:none'>{txt}{LT}/pre>"
        f"{LT}pre style='background:#071124;border:1px solid #1e3a5f;padding:12px;border-radius:8px;font-size:11px;color:#38bdf8;overflow-x:auto'>{json.dumps(pack, indent=2)}{LT}/pre>"
        + copy_js()
    )
'''

if "def render_brief_copy_bar(" not in s:
    s = s.replace("def render_wrap(", helper + "\ndef render_wrap(", 1)

if "render_brief_copy_bar(" not in s:
    s = s.replace(
        "            render_q1_milestones() +\n",
        "            render_q1_milestones() +\n            render_brief_copy_bar(days, d['sweeps'], cfg, d['rows']) +\n",
        1
    )
    s = s.replace(
        "        self._send(render_wrap(\"MIND OVER MACHINE // INVESTOR BRIEF (:8090)\", \"#fbbf24\", inner))",
        "        self._send(render_wrap(\"MIND OVER MACHINE // INVESTOR BRIEF (:8090)\", \"#fbbf24\", inner + copy_js()))",
        1
    )

old_demo = "            btn = \"<a href='/demo-pack.json' download='mind_over_machine_demo_pack.json' style='display:inline-block;margin-bottom:10px;background:#0284c7;color:#fff;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:700'>DOWNLOAD PRIVATE DEMO JSON</a>\"\n            body = json.dumps(pack, indent=2) if is_json else render_wrap(\"PRIVATE INVESTOR DEMO PACKAGE (:8090)\", \"#38bdf8\", f\"{btn}<pre>{json.dumps(pack, indent=2)}</pre>\")"
new_demo = "            body = json.dumps(pack, indent=2) if is_json else render_wrap(\"PRIVATE INVESTOR DEMO PACKAGE (:8090)\", \"#38bdf8\", render_demo_pack_ui(pack))"
if old_demo in s:
    s = s.replace(old_demo, new_demo, 1)

open(p, "w").write(s)
print("PATCHED forensic_8090.py WITH COPY BRIEF ON /investor-brief & /demo-pack")
