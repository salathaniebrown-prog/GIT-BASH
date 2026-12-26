import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Add Workflow 10 to github_public_workflows_sync.py
gh_sync = HOME / "projects/GIT-BASH/scripts/github_public_workflows_sync.py"
gsrc = gh_sync.read_text(encoding="utf-8")
wf10 = '''    "10_istio_lambda_otel_tracing.yml": """name: Istio-Telemetry-API-AWS-Lambda-Extension-and-W3C-Tracing
# Upstream patterns: istio/istio (telemetry.istio.io/v1alpha1), aws-samples/aws-lambda-extensions, open-telemetry/opentelemetry-python
on: [workflow_dispatch]
jobs:
  verify-mesh-lambda-tracing:
    runs-on: self-hosted
    steps:
      - run: python3 scripts/mesh_lambda_otel_telemetry.py
""",
'''
if "10_istio_lambda_otel_tracing.yml" not in gsrc:
    gsrc = gsrc.replace("def install_public_workflows():", wf10 + "}\n\ndef install_public_workflows():", 1)
    gsrc = gsrc.replace('- run: python3 scripts/astra_hcd_langflow_pipeline.py\n""",\n}', '- run: python3 scripts/astra_hcd_langflow_pipeline.py\n""",', 1)
    gh_sync.write_text(gsrc, encoding="utf-8")
    py_compile.compile(str(gh_sync), doraise=True)

# 2. Wire Workflow 10 into workflow_runner_8366.py
wrun = HOME / "projects/GIT-BASH/scripts/workflow_runner_8366.py"
wsrc = wrun.read_text(encoding="utf-8")
if 'startswith("10_")' not in wsrc:
    wsrc = wsrc.replace(
        '    else:\n        out = subprocess.check_output',
        '    elif wf_name.startswith("10_"):\n        m = subprocess.check_output(["python3", str(HOME / "projects/GIT-BASH/scripts/mesh_lambda_otel_telemetry.py")], text=True)\n        out = f"Istio v1alpha1 + Lambda Telemetry + W3C Trace OK | {m.strip()[:120]}"\n    else:\n        out = subprocess.check_output',
        1,
    )
    wrun.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wrun), doraise=True)

# 3. Add POST /2022-12-13/telemetry, GET /mesh-trace, button & card to :8366
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")

post_handler = '''    def do_POST(self):
        if self.path.startswith("/2022-12-13/telemetry"):
            clen = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(clen).decode("utf-8", errors="ignore") if clen else "[]"
            import importlib.util
            spec = importlib.util.spec_from_file_location("ml_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/mesh_lambda_otel_telemetry.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            evs = json.loads(raw) if raw.strip().startswith("[") else None
            self._send_gz(json.dumps(mod.ingest_lambda_telemetry(evs)).encode(), "application/json")
            return
        self.send_response(404); self.end_headers()

    def do_GET(self):'''

if "def do_POST(self):" not in dsrc:
    dsrc = dsrc.replace("    def do_GET(self):", post_handler, 1)

trace_route = '''        if self.path.startswith("/mesh-trace"):
            import importlib.util
            spec = importlib.util.spec_from_file_location("ml_mod", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/mesh_lambda_otel_telemetry.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.run_mesh_and_tracing_sweep()).encode(), "application/json")
            return
        if self.path.startswith("/hcd-search"):'''

if 'startswith("/mesh-trace")' not in dsrc:
    dsrc = dsrc.replace('        if self.path.startswith("/hcd-search"):', trace_route, 1)

btn10 = '''<button onclick="runWf('10_istio_lambda_otel_tracing.yml')" style="background:#083344;color:#f8fafc;border:1px solid #22d3ee;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 10 ISTIO + LAMBDA + TRACE</button>\n</div></div>'''
mesh_card = '''<div id="meshTraceBox" style="background:#0f172a;border:1px solid #0e7490;border-radius:8px;padding:10px;margin-top:8px;font-size:11px"><b style="color:#22d3ee">ISTIO TELEMETRY API + AWS LAMBDA EXTENSION + W3C DISTRIBUTED TRACING</b><div id="meshTraceBody" style="margin-top:4px;color:#cbd5e1;line-height:1.5">Collecting Envoy mTLS spans &amp; Lambda runtime telemetry...</div></div>\n<div id="portBadges"'''
mesh_js = '''async function loadMeshTrace(){{const r=await fetch('/mesh-trace');const d=await r.json();const im=d.istio_mesh||{{}};const lm=d.aws_lambda_telemetry||{{}};const tr=d.w3c_tracing||{{}};const b=document.getElementById('meshTraceBody');if(b)b.innerHTML=`<b>Istio Mesh:</b> <code>${{im.api_version}}</code> (${{im.mtls_mode}}) | <b>W3C Traceparent:</b> <code>${{tr.traceparent}}</code><br><b>AWS Lambda Telemetry API:</b> <code>${{lm.api_version}}</code> | Buffered Events: <b>${{lm.events_buffered}}</b> | Cold Starts: <b style="color:#4ade80">${{lm.cold_starts}}</b> | Avg Billed: <b>${{lm.avg_billed_ms}} ms</b>`;}}loadMeshTrace();\nasync function searchHcd()'''

if 'id="meshTraceBox"' not in dsrc:
    dsrc = dsrc.replace("</div></div>\n<div id=\"portBadges\"", btn10 + "\n<div id=\"portBadges\"", 1)
    dsrc = dsrc.replace('<div id="portBadges"', mesh_card, 1)
    dsrc = dsrc.replace("async function searchHcd()", mesh_js, 1)

deck.write_text(dsrc, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired Istio Telemetry API + AWS Lambda Telemetry API + W3C Tracing into :8366")
