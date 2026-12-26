import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

fn = '''
def _repo_commits():
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("dc_tpl", str(pathlib.Path.home() / "projects/GIT-BASH/scripts/dc_repo_template_engine.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.sync_templates_to_datacenters()
    except Exception as e:
        return {"repos_synced": 0, "error": str(e)}
'''

if "_repo_commits" not in src:
    src = src.replace("def _sat_solar():", fn + "\ndef _sat_solar():", 1)
    src = src.replace('"sat_solar": _sat_solar(),', '"sat_solar": _sat_solar(), "repo_templates": _repo_commits(),', 1)

card = '<div id="repoCard" style="background:#0f172a;border:1px solid #312e81;border-radius:8px;padding:8px;margin-top:8px;font-size:11px"><b style="color:#a855f7">5-REPO WORKFLOWS, COMMITS &amp; DATACENTER TEMPLATES</b><div style="margin-top:4px;color:#cbd5e1">Syncing local commits &amp; blueprints...</div></div>\n<div id="portBadges"'
js = '''const rt=d.repo_templates||{{}};const rc=document.getElementById('repoCard');if(rc&&Array.isArray(rt.commits))rc.innerHTML=`<b style="color:#a855f7">5-REPO WORKFLOWS, COMMITS &amp; DATACENTER TEMPLATES (${{rt.repos_synced}}/5 SYNCED)</b><div style="margin-top:4px;color:#cbd5e1">${{rt.commits.map(c=>`<code>${{c.repo}}@${{c.sha}}</code>`).join(' | ')}}</div>`;const pb=document.getElementById('portBadges');'''

if 'id="repoCard"' not in src:
    src = src.replace('<div id="portBadges"', card, 1)
    src = src.replace("const pb=document.getElementById('portBadges');", js, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired 5-Repo Workflows, Commits & Templates card into :8365")
