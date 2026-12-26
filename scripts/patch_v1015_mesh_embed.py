import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

mesh_block = '''<div style="margin-top:10px;border:1px solid #1e3a5f;border-radius:8px;overflow:hidden;background:#050b18">
<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#0f172a;font-size:11px">
<b style="color:#a855f7">LIVE 3D MESH VIEWPORT // :8321 SPATIAL CORE</b>
<a href="http://localhost:8321" target="_blank" style="color:#38bdf8;text-decoration:none">[OPEN FULL 3D ↗]</a></div>
<iframe src="http://localhost:8321" style="width:100%;height:340px;border:0;display:block;background:#020617"></iframe></div>
<canvas id="gpuCanvas"'''

if 'src="http://localhost:8321"' not in src:
    src = src.replace('<canvas id="gpuCanvas"', mesh_block, 1)
    src = src.replace("setTimeout(()=>location.reload(),8000);", "setTimeout(()=>location.reload(),20000);", 1)
    p.write_text(src, encoding="utf-8")
    py_compile.compile(str(p), doraise=True)
    print("[✓] Embedded live :8321 Three.js 3D Mesh inside :8365")
