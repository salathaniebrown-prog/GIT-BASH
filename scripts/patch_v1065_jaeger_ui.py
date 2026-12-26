import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Register Workflow 11 across all 5 repos
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf11 = '''    "11_springboot_micrometer_fastapi_jaeger.yml": """name: SpringBoot-Micrometer-FastAPI-OTel-Jaeger-Adaptive-Sampling
# Upstream patterns: micrometer-metrics/tracing, open-telemetry/opentelemetry-python-contrib, jaegertracing/jaeger
on: [workflow_dispatch]
jobs:
  run-polyglot-tracing-and-sampling:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/otel_jaeger_micrometer_v1065.py
""",
'''
if "11_springboot_micrometer_fastapi_jaeger.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf11 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/mesh_lambda_otel_telemetry.py\n""",\n}', '- run: python3 scripts/mesh_lambda_otel_telemetry.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 11 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("11_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("11_"):\n        j = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/otel_jaeger_micrometer_v1065.py")], text=True)\n        out = f"SpringBoot+Micrometer+FastAPI OTel+Jaeger Waterfall OK | {j.strip()[:115]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add /jaeger endpoint, Workflow 11 button & Jaeger Waterfall card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

j_route = '''        if self.path.startswith("/jaeger"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("jg_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/otel_jaeger_micrometer_v1065.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.generate_trace_waterfall()).encode(), "application/json")
            return
        if self.path.startswith("/mesh-trace"):'''

if 'startswith("/jaeger")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/mesh-trace"):', j_route, 1)

btn11 = '''<button onclick="runWf('11_springboot_micrometer_fastapi_jaeger.yml');loadJaeger();" style="background:#3b0764;color:#f8fafc;border:1px solid #f472b6;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 11 SPRING+FASTAPI+JAEGER</button>\n</div></div>'''
j_card = '''<div id="jaegerBox" style="background:#0f172a;border:1px solid #be185d;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#f472b6">JAEGER UI WATERFALL // SPRING BOOT MICROMETER + FASTAPI OTEL + ADAPTIVE SAMPLING</b><div id="jaegerBody" style="margin-top:6px;color:#cbd5e1">Rendering distributed span waterfall...</div></div>\n<div id="portBadges"'''
j_js = '''async function loadJaeger(){{const r=await fetch('/jaeger');const d=await r.json();const sm=d.sampling||{{}};const bars=(d.spans||[]).map(s=>`<div style="margin:3px 0"><span style="color:#94a3b8">[${{s.kind}}]</span> <b>${{s.service}}</b> → <code>${{s.op}}</code> (${{(s.dur_us/1000).toFixed(2)}}ms)<div style="background:#1e293b;height:5px;border-radius:3px"><div style="margin-left:${{Math.min(70,(s.start_us/70))}}%;width:${{Math.max(8,Math.min(90,(s.dur_us/70)))}}%;background:#f472b6;height:5px;border-radius:3px"></div></div></div>`).join('');const b=document.getElementById('jaegerBody');if(b)b.innerHTML=`Trace: <code>${{d.trace_id}}</code> | Head: <b>${{sm.head_ratio*100}}%</b> | Adaptive: <b>${{sm.adaptive_ratio*100}}%</b> | Tail Override: <b style="color:#4ade80">${{sm.tail_override}}</b> (${{sm.decision}})${{bars}}`;}}loadJaeger();\nasync function loadMeshTrace()'''

if 'id="jaegerBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn11 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', j_card, 1)
    dsrc = dsrc.replace("async function loadMeshTrace()", j_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired Spring Boot Micrometer + FastAPI OTel + Jaeger Waterfall UI into :8366")
