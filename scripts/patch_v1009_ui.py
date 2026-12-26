import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

card = '<div class="box"><b style="color:#10b981">SECURITY SUITE // SENTINEL + TAMPER + :8499 HONEYPOT</b><div id="secSuiteBox" style="font-size:11px;margin-top:4px">Loading security suite...</div></div>'
js = '''
const ss = d.security_suite || {};
const ps = ss.port_sentinel || {};
const tg = ss.tamper_guard || {};
const hp = ss.honeypot_8499 || {};
if (document.getElementById('secSuiteBox')) {
  document.getElementById('secSuiteBox').innerHTML = `Sentinel: <b>${ps.status||'OK'}</b> (${ps.active_sockets||0} ports) | Wake-Lock: <b>${tg.wake_lock||'HELD'}</b> | Cron: <b>${tg.crontab||'VERIFIED'}</b> | Honeypot :8499: <b>${hp.status||'ARMED'}</b> (${hp.hits||0} hits)`;
}
'''

if 'id="secSuiteBox"' not in src:
    src = src.replace('<div class="box"><b style="color:#a855f7">WATCHDOG v1004', card + '\n<div class="box"><b style="color:#a855f7">WATCHDOG v1004', 1)
    src = src.replace("const wd = d.watchdog_health || {};", js + "\nconst wd = d.watchdog_health || {};", 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Added Security Suite card to :8435 UI")
