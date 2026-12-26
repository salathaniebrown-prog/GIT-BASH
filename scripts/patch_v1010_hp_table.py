import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
src = p.read_text(encoding="utf-8")

old_q = 'res["honeypot_8499"]["hits"] = con.execute("SELECT COUNT(*) FROM honeypot_hits").fetchone()[0]'
new_q = '''res["honeypot_8499"]["hits"] = con.execute("SELECT COUNT(*) FROM honeypot_hits").fetchone()[0]
            res["honeypot_8499"]["recent"] = [{"ts": r[0], "ip": r[1], "port": r[2], "payload": r[3]} for r in con.execute("SELECT ts, src_ip, src_port, payload FROM honeypot_hits ORDER BY id DESC LIMIT 5").fetchall()]'''

if '"recent"' not in src and old_q in src:
    src = src.replace(old_q, new_q, 1)

tbl_html = '''<div id="secSuiteBox" style="font-size:11px;margin-top:4px">Loading security suite...</div>
<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11px">
<thead><tr style="color:#10b981;border-bottom:1px solid #064e3b;text-align:left"><th>TIME (UTC)</th><th>SRC IP</th><th>PORT</th><th>PAYLOAD</th></tr></thead>
<tbody id="hpTbl"><tr><td colspan="4">No probes trapped yet.</td></tr></tbody></table>'''

tbl_js = '''
const hpTbl = document.getElementById('hpTbl');
if (hpTbl && Array.isArray(hp.recent)) {
  hpTbl.innerHTML = hp.recent.length
    ? hp.recent.map(h => `<tr style="border-bottom:1px solid #052e16"><td>${h.ts}</td><td><b>${h.ip}</b></td><td>${h.port}</td><td><code>${h.payload}</code></td></tr>`).join('')
    : '<tr><td colspan="4">No probes trapped yet.</td></tr>';
}
'''

if 'id="hpTbl"' not in src:
    src = src.replace('<div id="secSuiteBox" style="font-size:11px;margin-top:4px">Loading security suite...</div>', tbl_html, 1)
    src = src.replace("const wd = d.watchdog_health || {};", tbl_js + "\nconst wd = d.watchdog_health || {};", 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Added Honeypot Probe Table to :8435")
