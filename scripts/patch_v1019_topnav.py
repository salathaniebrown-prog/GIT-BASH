import pathlib, py_compile

HOME = pathlib.Path.home()
NAV = '<div style="position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;background:#090d16;border-bottom:1px solid #1e3a5f;font-family:monospace;font-size:11px"><b style="color:#38bdf8;margin-right:6px">ASTRA VDC //</b><a href="http://localhost:8321" style="color:#c084fc;text-decoration:none;padding:3px 7px;border:1px solid #4c1d95;border-radius:5px">:8321 3D-MESH</a><a href="http://localhost:8350" style="color:#38bdf8;text-decoration:none;padding:3px 7px;border:1px solid #1e3a5f;border-radius:5px">:8350 VDC-ALPHA</a><a href="http://localhost:8355" style="color:#38bdf8;text-decoration:none;padding:3px 7px;border:1px solid #1e3a5f;border-radius:5px">:8355 VDC-BETA</a><a href="http://localhost:8365" style="color:#4ade80;text-decoration:none;padding:3px 7px;border:1px solid #14532d;border-radius:5px">:8365 GFX+SAT</a><a href="http://localhost:8435" style="color:#fb7185;text-decoration:none;padding:3px 7px;border:1px solid #881337;border-radius:5px">:8435 SEC+SQLVM</a></div>'

targets = [
    HOME / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py",
    HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py",
    HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py",
]

for p in targets:
    if not p.exists():
        continue
    src = p.read_text(encoding="utf-8")
    if "ASTRA VDC //" not in src and "<body" in src:
        idx = src.find(">", src.find("<body")) + 1
        src = src[:idx] + NAV + src[idx:]
        p.write_text(src, encoding="utf-8")
        py_compile.compile(str(p), doraise=True)
        print("[✓] Added Unified Top Nav to:", p.name)
