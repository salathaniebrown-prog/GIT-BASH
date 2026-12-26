import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

fn = '''
def _gh_workflows():
    try:
        import sqlite3
        db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"
        con = sqlite3.connect(str(db), timeout=10.0)
        rows = con.execute("SELECT fname, sha256 FROM public_gh_workflows ORDER BY fname").fetchall()
        con.close()
        return [{"name": r[0], "sha": r[1]} for r in rows]
    except Exception:
        return []
'''

if "_gh_workflows" not in src:
    src = src.replace("def _repo_commits():", fn + "\ndef _repo_commits():", 1)
    src = src.replace('"repo_templates": _repo_commits(),', '"repo_templates": _repo_commits(), "gh_workflows": _gh_workflows(),', 1)

box = '<div id="ghWfBox" style="background:#0f172a;border:1px solid #14532d;border-radius:8px;padding:8px;margin-top:8px;font-size:11px"><b style="color:#4ade80">PUBLIC GITHUB WORKFLOWS // DATACENTER + CRYPTO + SERVER + SECURITY</b><div style="margin-top:4px;color:#cbd5e1">Loading 5 main workflow blueprints...</div></div>\n<div id="portBadges"'
js = '''const gw=d.gh_workflows||[];const gb=document.getElementById('ghWfBox');if(gb&&gw.length)gb.innerHTML=`<b style="color:#4ade80">PUBLIC GITHUB WORKFLOWS (${{gw.length}} MAIN BLUEPRINTS ACTIVE ACROSS 5 REPOS)</b><div style="margin-top:4px;color:#cbd5e1">${{gw.map(w=>`<code>${{w.name}}</code>`).join(' | ')}}</div>`;const pb=document.getElementById('portBadges');'''

if 'id="ghWfBox"' not in src:
    src = src.replace('<div id="portBadges"', box, 1)
    src = src.replace("const pb=document.getElementById('portBadges');", js, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired Public GitHub Workflow Catalog into :8365")
