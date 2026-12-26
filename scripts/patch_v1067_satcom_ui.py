import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Register Workflow 13 across all 5 repos
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf13 = '''    "13_satnogs_skyroof_openc3_mavlink_ai.yml": """name: SkyRoof-SDR-SatNOGS-Gpredict-OpenC3-COSMOS-MAVLink-SatGuard-AI
# Upstream patterns: MihajloNesic/SkyRoof, libre-space-foundation/satnogs-client, csete/gpredict, OpenC3/cosmos, ArduPilot/mavlink
on: [workflow_dispatch]
jobs:
  satcom-doppler-and-ai-anomaly:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/sat_ground_station_sdr_v1067.py
""",
'''
if "13_satnogs_skyroof_openc3_mavlink_ai.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf13 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/google_secops_chronicle_v1066.py\n""",\n}', '- run: python3 scripts/google_secops_chronicle_v1066.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 13 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("13_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("13_"):\n        st = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/sat_ground_station_sdr_v1067.py")], text=True)\n        out = f"SkyRoof+SatNOGS+OpenC3+MAVLink+SatGuard AI OK | {st.strip()[:105]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add /satcom endpoint, Workflow 13 button & Ground Station / SatGuard AI card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

sat_route = '''        if self.path.startswith("/satcom"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("sc_sat", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/sat_ground_station_sdr_v1067.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.run_satcom_telemetry_cycle()).encode(), "application/json")
            return
        if self.path.startswith("/secops"):'''

if 'startswith("/satcom")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/secops"):', sat_route, 1)

btn13 = '''<button onclick="runWf('13_satnogs_skyroof_openc3_mavlink_ai.yml');loadSatCom();" style="background:#1e1b4b;color:#f8fafc;border:1px solid #38bdf8;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 13 SATNOGS+SKYROOF+OPENC3+AI</button>\n</div></div>'''
sat_box = '''<div id="satComBox" style="background:#0f172a;border:1px solid #0284c7;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#38bdf8">GROUND STATION &amp; SDR // SKYROOF + SATNOGS + GPREDICT + OPENC3 COSMOS + MAVLINK + SATGUARD AI</b><div id="satComBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Computing Doppler shift, MAVLink frames &amp; GMV PitIA multivariate score...</div></div>\n<div id="portBadges"'''
sat_js = '''async function loadSatCom(){{const r=await fetch('/satcom');const d=await r.json();const g=d.ground_station||{{}};const a=d.ai_diagnostics||{{}};const ch=a.channels||{{}};const b=document.getElementById('satComBody');if(b)b.innerHTML=`<b>Station:</b> ${{g.id}} | <b>Az/El:</b> ${{g.az_deg}}° / <b>${{g.el_deg}}°</b> | <b>Doppler:</b> <code>${{g.doppler_khz}} kHz</code> (Track: <b>${{g.freq_mhz}} MHz</b>)<br><b>Suites:</b> ${{d.stack}}<br><b>AI Anomaly (${{a.engine}}):</b> <b style="color:#4ade80">${{a.status}}</b> (PitIA Score: <b>${{a.mahalanobis_score}}</b> | Bus: ${{ch.bus_v}}V, Solar: ${{ch.solar_a}}A, SNR: ${{ch.snr_db}}dB)`;}}loadSatCom();\nasync function loadSecOps()'''

if 'id="satComBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn13 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', sat_box, 1)
    dsrc = dsrc.replace("async function loadSecOps()", sat_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired SkyRoof SDR + SatNOGS + Gpredict + OpenC3 COSMOS + MAVLink + SatGuard AI into :8366")
