import pathlib, py_compile

wd = pathlib.Path.home() / "projects/GIT-BASH/scripts/master_watchdog_v996.py"
src = wd.read_text(encoding="utf-8")

hook = '''
def _ensure_mesh_3d_8321():
    import pathlib, socket, subprocess
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", 8321)) != 0:
            m3 = pathlib.Path.home() / "projects/GIT-BASH/mesh_3d.py"
            if not m3.exists():
                m3 = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/mesh_3d.py"
            if m3.exists():
                subprocess.Popen(["python3", "-Ou", str(m3)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
'''

if "_ensure_mesh_3d_8321" not in src:
    src = hook + "\n" + src
    src = src.replace("_ensure_gfx_deck_8365()", "_ensure_gfx_deck_8365()\n        _ensure_mesh_3d_8321()", 1)
    wd.write_text(src, encoding="utf-8")
    py_compile.compile(str(wd), doraise=True)
    print("[✓] Wired :8321 mesh_3d.py auto-supervision into watchdog")
