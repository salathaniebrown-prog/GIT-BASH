import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

old_line = 'res = {"port_sentinel": {}, "tamper_guard": {}, "honeypot_8499": {"hits": 0, "status": "ARMED"}}'
new_line = '''res = {"port_sentinel": {}, "tamper_guard": {}, "io_health": {}, "honeypot_8499": {"hits": 0, "status": "ARMED"}}
    try:
        spec = importlib.util.spec_from_file_location("io_mod", str(base / "io_health_guard.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        res["io_health"] = mod.check_io_health()
    except Exception as e:
        res["io_health"] = {"status": "ERR", "error": str(e)}'''

if '"io_health"' not in src and old_line in src:
    src = src.replace(old_line, new_line, 1)

io_html = '<div class="box"><b style="color:#f59e0b">FLASH &amp; I/O WEAR SENTINEL // eMMC/UFS GUARD</b><div id="ioBox" style="font-size:11px;margin-top:4px">Probing fsync latency...</div></div>'
io_js = '''
const ioh = ss.io_health || {};
if (document.getElementById('ioBox')) {
  document.getElementById('ioBox').innerHTML = `I/O Status: <b style="color:${ioh.status==='HEALTHY'?'#4ade80':'#fb7185'}">${ioh.status||'OK'}</b> | fsync: <b>${ioh.fsync_ms||0} ms</b> | Free Flash: <b>${ioh.free_gb||0} GB</b> | SQLite: <code>${ioh.sqlite_mode||'WAL'}</code>`;
}
'''

if 'id="ioBox"' not in src:
    src = src.replace('<div class="box"><b style="color:#10b981">SECURITY SUITE', io_html + '\n<div class="box"><b style="color:#10b981">SECURITY SUITE', 1)
    src = src.replace("const ss = d.security_suite || {};", "const ss = d.security_suite || {};\n" + io_js, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired Flash & I/O Wear Sentinel into :8435")
