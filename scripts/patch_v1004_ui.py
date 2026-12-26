import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

html = '''<div class="box"><b style="color:#a855f7">WATCHDOG v1004 // SELF-HEAL GUARD</b><div id="wdStatus" style="font-size:11px;margin-top:4px">Loading...</div></div>
<div class="box"><b style="color:#38bdf8">SQL SERVER VM MEMORY &amp; vNUMA</b><div id="sqlMemBox" style="font-size:11px;margin-top:4px">Loading...</div></div>
<div class="box"><b style="color:#f43f5e">SHELL CATCHER // 5-REPO AST &amp; EXIT GUARD</b><div id="scStatus" style="font-size:11px;margin-top:4px">Loading...</div></div>'''

js = '''
const wd = d.watchdog_health || {};
if (document.getElementById('wdStatus')) document.getElementById('wdStatus').innerHTML = `Engine: <b>${wd.engine||'v1004'}</b> | Rollback: <b>ON</b> | Pulse: <code>${wd.ts||''}</code>`;
if (document.getElementById('sqlMemBox') && Array.isArray(d.sql_vm_memory)) document.getElementById('sqlMemBox').innerHTML = d.sql_vm_memory.map(s => `${s.tier}: <b>${s.max_server_memory_mb} MB</b> (${s.numa_nodes}N)`).join(' | ');
const sc = d.shell_catcher || {};
if (document.getElementById('scStatus')) document.getElementById('scStatus').innerHTML = `Status: <b>${sc.status||'ACTIVE'}</b> | Repos: <b>${sc.repos_monitored||5}/5</b> | Py: <b>${sc.py_files_audited||0}</b>`;
'''

if 'id="wdStatus"' not in src:
    src = src.replace('<div class="box"><b style="color:#22c55e">ROLLING BACKUP VAULT', html + '\n<div class="box"><b style="color:#22c55e">ROLLING BACKUP VAULT', 1)
    src = src.replace("const vt = document.getElementById('vaultTbl');", js + "\nconst vt = document.getElementById('vaultTbl');", 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Code 2: UI patched & compiled")
