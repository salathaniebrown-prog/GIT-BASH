import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Register Workflow 08 in github_public_workflows_sync.py
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf8 = '''    "08_openusd_geospatial_tft_twin.yml": """name: OpenUSD-Geospatial-USGS-SimReady-TFT-DigitalTwin
# Upstream patterns: PixarAnimationStudios/OpenUSD, NVIDIA-Omniverse/SimReady, pytorch-forecasting/TFT, USGS-3DEP
on: [workflow_dispatch]
jobs:
  compose-openusd-and-tft-twin:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/openusd_geospatial_twin_v1030.py
""",
'''
if "08_openusd_geospatial_tft_twin.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf8 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/hyperscale_ai_center_v1028.py\n""",\n}', '- run: python3 scripts/hyperscale_ai_center_v1028.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 08 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("08_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("08_"):\n        u = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/openusd_geospatial_twin_v1030.py")], text=True)\n        out = f"OpenUSD 6-Layer + USGS + SimReady + TFT Twin OK | {u.strip()[:130]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add /usd-twin endpoint + live card & button to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

usd_route = '''        if self.path.startswith("/usd-twin"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("usd_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/openusd_geospatial_twin_v1030.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.build_openusd_geospatial_twin()).encode(), "application/json")
            return
        if self.path.startswith("/hyperscale"):'''

if 'startswith("/usd-twin")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/hyperscale"):', usd_route, 1)

btn8 = '''<button onclick="runWf('08_openusd_geospatial_tft_twin.yml')" style="background:#3b0764;color:#f8fafc;border:1px solid #c084fc;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 08 OPENUSD+USGS+TFT TWIN</button>\n</div></div>'''
usd_card = '''<div id="usdTwinBox" style="background:#0f172a;border:1px solid #6b21a8;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#c084fc">OPENUSD MULTI-CAD DIGITAL TWIN // USGS TERRAIN + SIMREADY + TEMPORAL FUSION TRANSFORMER</b><div id="usdTwinBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Composing 6 OpenUSD layers &amp; TFT multi-horizon forecast...</div></div>\n<div id="portBadges"'''
usd_js = '''async function loadUsdTwin(){{const r=await fetch('/usd-twin');const d=await r.json();const g=d.geospatial_usgs||{{}};const u=d.openusd_stage||{{}};const s=d.simready_and_cabling_ai||{{}};const t=(d.tft_forecast||{{}}).horizons||{{}};const b=document.getElementById('usdTwinBody');if(b)b.innerHTML=`<b>USGS Geospatial:</b> ${{g.elevation_m}}m ASL (${{g.source}}) | ${{g.grade_clearance}}<br><b>OpenUSD Stage:</b> <code>${{u.root}}</code> (${{u.composed_layers}} Layers, SHA <code>${{u.usd_sha256}}</code>) | <b>CAD:</b> ${{u.multi_cad}}<br><b>SimReady &amp; Cabling AI:</b> <span style="color:#4ade80">${{s.equipment_validated}}</span> | ${{s.cabling_audit}}<br><b>TFT Forecast:</b> +15m: <b>${{(t['+15m']||{{}}).pred_mw}} MW</b> (${{(t['+15m']||{{}}).cold_plate_c}}°C) | +1h: <b>${{(t['+1h']||{{}}).pred_mw}} MW</b> | +6h: <b>${{(t['+6h']||{{}}).pred_mw}} MW</b>`;}}loadUsdTwin();\nasync function loadHs(g)'''

if 'id="usdTwinBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn8 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', usd_card, 1)
    dsrc = dsrc.replace("async function loadHs(g)", usd_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired OpenUSD + USGS Geospatial + SimReady + TFT Digital Twin into :8366")
