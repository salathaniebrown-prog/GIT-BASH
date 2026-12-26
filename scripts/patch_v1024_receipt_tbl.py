import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

tbl = '''<div id="wfOut" style="margin-top:6px;color:#38bdf8;font-size:11px">Tap any workflow button to run locally &amp; mint SHA-256 receipt:</div>
<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:10px"><thead><tr style="color:#4ade80;border-bottom:1px solid #14532d;text-align:left"><th>TIME</th><th>WORKFLOW</th><th>SHA-256 RECEIPT</th><th>RESULT</th></tr></thead><tbody id="wfTbl"><tr><td colspan="4">Ready to execute workflows...</td></tr></tbody></table>'''

js_up = '''if(o)o.innerHTML=`<b style="color:#4ade80">[✓ RECEIPT ${{d.receipt}}]</b> ${{d.workflow||w}} @ ${{d.ts}}`;const wt=document.getElementById('wfTbl');if(wt&&Array.isArray(d.recent))wt.innerHTML=d.recent.map(x=>`<tr style="border-bottom:1px solid #052e16"><td>${{x.ts}}</td><td><b>${{x.wf}}</b></td><td><code>${{x.sha}}</code></td><td>${{x.out}}</td></tr>`).join('');'''

if 'id="wfTbl"' not in src:
    src = src.replace('<div id="wfOut" style="margin-top:6px;color:#38bdf8;font-size:11px">Tap any workflow button to run locally &amp; mint SHA-256 receipt:</div>', tbl, 1)
    src = src.replace("if(o)o.innerHTML=`<b style=\"color:#4ade80\">[✓ RECEIPT ${{d.receipt}}]</b> ${{d.wf||w}} @ ${{d.ts}}`;", js_up, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Added Live Execution Receipt Ledger Table to :8366")
