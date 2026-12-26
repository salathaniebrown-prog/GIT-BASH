import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Register Workflow 12 across all 5 repos
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf12 = '''    "12_google_secops_chronicle_udm_yaral.yml": """name: Google-SecOps-Chronicle-OTel-UDM-YARAL-and-SOAR-Mesh
# Upstream patterns: google/secops-wrapper, observIQ/bindplane-agent, open-telemetry/opamp-spec, chronicle/detection-rules
on: [workflow_dispatch]
jobs:
  chronicle-udm-yaral-soar:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/google_secops_chronicle_v1066.py
""",
'''
if "12_google_secops_chronicle_udm_yaral.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf12 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/otel_jaeger_micrometer_v1065.py\n""",\n}', '- run: python3 scripts/otel_jaeger_micrometer_v1065.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 12 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("12_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("12_"):\n        s = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/google_secops_chronicle_v1066.py")], text=True)\n        out = f"Google SecOps Chronicle UDM + YARA-L + SOAR Mesh OK | {s.strip()[:110]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add /secops endpoint, Workflow 12 button & Chronicle SIEM/SOAR card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

s_route = '''        if self.path.startswith("/secops"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("so_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/google_secops_chronicle_v1066.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.run_chronicle_secops_pipeline()).encode(), "application/json")
            return
        if self.path.startswith("/jaeger"):'''

if 'startswith("/secops")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/jaeger"):', s_route, 1)

btn12 = '''<button onclick="runWf('12_google_secops_chronicle_udm_yaral.yml');loadSecOps();" style="background:#064e3b;color:#f8fafc;border:1px solid #34d399;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 12 GOOGLE SECOPS UDM+YARA-L</button>\n</div></div>'''
s_card = '''<div id="secOpsBox" style="background:#0f172a;border:1px solid #059669;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#34d399">GOOGLE SECOPS (CHRONICLE SIEM + SOAR) // BINDPLANE + OPAMP + UDM + YARA-L 2.0</b><div id="secOpsBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Streaming OTel UDM telemetry &amp; evaluating YARA-L 2.0 rules...</div></div>\n<div id="portBadges"'''
s_js = '''async function loadSecOps(){{const r=await fetch('/secops');const d=await r.json();const b=document.getElementById('secOpsBody');if(b)b.innerHTML=`<b>Collector:</b> ${{d.collector}} | <b>Exporter:</b> <code>${{d.otlp_exporter}}</code><br><b>UDM Records Indexed:</b> <b>${{d.udm_records_indexed}}</b> (Query: <b>${{d.search_latency_ms}} ms</b>) | <b>YARA-L Rule:</b> <code>${{d.yaral_rule}}</code><br><b>Chronicle SOAR Closed-Loop:</b> <span style="color:#4ade80"><b>${{d.soar_playbook}}</b></span>`;}}loadSecOps();\nasync function loadJaeger()'''

if 'id="secOpsBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn12 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', s_card, 1)
    dsrc = dsrc.replace("async function loadJaeger()", s_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired Google SecOps Chronicle UDM + YARA-L 2.0 + SOAR Mesh into :8366")
