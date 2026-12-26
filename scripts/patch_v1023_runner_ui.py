import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

run_route = '''        if self.path.startswith("/run"):
            import importlib.util, urllib.parse
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            wf = qs.get("wf", ["01_crypto_node_rpc_ledger.yml"])[0]
            spec = importlib.util.spec_from_file_location("wf_run", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/workflow_runner_8366.py"))
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            self._send_gz(json.dumps(mod.execute_workflow(wf)).encode(), "application/json")
            return
        if self.path.startswith("/api"):'''

if 'startswith("/run")' not in src:
    src = src.replace('        if self.path.startswith("/api"):', run_route, 1)

ui_add = '''<div id="wfOut" style="margin-top:6px;color:#38bdf8;font-size:11px">Tap any workflow button to run locally &amp; mint SHA-256 receipt:</div>
<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
<button onclick="runWf('01_crypto_node_rpc_ledger.yml')" style="background:#1e3a5f;color:#f8fafc;border:1px solid #38bdf8;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 01 CRYPTO RPC</button>
<button onclick="runWf('02_datacenter_k8s_gpu_fabric.yml')" style="background:#1e3a5f;color:#f8fafc;border:1px solid #a855f7;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 02 GPU/MESH</button>
<button onclick="runWf('03_server_iac_terraform_ansible.yml')" style="background:#1e3a5f;color:#f8fafc;border:1px solid #22c55e;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 03 SERVER IAC</button>
<button onclick="runWf('04_telemetry_prometheus_ebpf.yml')" style="background:#1e3a5f;color:#f8fafc;border:1px solid #f59e0b;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 04 I/O TELEMETRY</button>
<button onclick="runWf('05_devsecops_trivy_codeql_audit.yml')" style="background:#3f1d2e;color:#f8fafc;border:1px solid #f43f5e;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px">▶ 05 AST AUDIT</button>
</div></div>\n<div id="portBadges"'''

js_fn = '''async function runWf(w){{const o=document.getElementById('wfOut');if(o)o.innerHTML='Executing '+w+'...';const r=await fetch('/run?wf='+encodeURIComponent(w));const d=await r.json();if(o)o.innerHTML=`<b style="color:#4ade80">[✓ RECEIPT ${{d.receipt}}]</b> ${{d.wf||w}} @ ${{d.ts}}`;}}\nsetInterval(async()=>'''

if "runWf(" not in src:
    src = src.replace('</div>\n<div id="portBadges"', ui_add, 1)
    src = src.replace("setInterval(async()=>", js_fn, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired /run self-hosted workflow executor & receipt buttons into :8366")
