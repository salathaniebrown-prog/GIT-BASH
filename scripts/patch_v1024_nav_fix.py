import pathlib, py_compile

HOME = pathlib.Path.home()
vdc = HOME / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"
vtxt = vdc.read_text(encoding="utf-8")
if "<script>" in vtxt and "location.port" in vtxt:
    vtxt = vtxt.split("<script>")[0] + vtxt.split("</script>", 1)[1]

SAFE_JS = '<script>(()=>{const p=location.port;document.querySelectorAll("a").forEach(a=>{if(p&&a.href.includes(":"+p)){a.style.background="#1e293b";a.style.fontWeight="bold";a.style.boxShadow="0 0 8px #38bdf8";}});})();</script>'

for f in (vdc, HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py", HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"):
    if not f.exists():
        continue
    src = f.read_text(encoding="utf-8")
    if "<script>" in src and "location.port" in src:
        src = src.split("<script>")[0] + src.split("</script>", 1)[1]
    if ":8435 SEC+SQLVM</a></div>" in src:
        src = src.replace(":8435 SEC+SQLVM</a></div>", ":8435 SEC+SQLVM</a></div>" + SAFE_JS, 1)
    f.write_text(src, encoding="utf-8")
    py_compile.compile(str(f), doraise=True)
    print("[✓] Fixed & compiled:", f.name)
