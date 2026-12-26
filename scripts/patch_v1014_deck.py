import pathlib, py_compile

wd = pathlib.Path.home() / "projects/GIT-BASH/scripts/master_watchdog_v996.py"
wsrc = wd.read_text(encoding="utf-8")
hook = '''
def _ensure_gfx_deck_8365():
    import pathlib, socket, subprocess
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", 8365)) != 0:
            dk = str(pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py")
            subprocess.Popen(["python3", "-Ou", dk], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
'''
if "_ensure_gfx_deck_8365" not in wsrc:
    wsrc = hook + "\n" + wsrc
    wsrc = wsrc.replace("_ensure_vdc_portals()", "_ensure_vdc_portals()\n        _ensure_gfx_deck_8365()", 1)
    wd.write_text(wsrc, encoding="utf-8")
    py_compile.compile(str(wd), doraise=True)

vdc = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py"
vsrc = vdc.read_text(encoding="utf-8")
if "8365" not in vsrc:
    vsrc = vsrc.replace('(8355, "VDC BETA TWIN", "Piedmont-East Mirror"),', '(8355, "VDC BETA TWIN", "Piedmont-East Mirror"),\n    (8365, "PC GFX & HTOP DECK", "Gzip + GPU + Server Control"),', 1)
    vdc.write_text(vsrc, encoding="utf-8")
    py_compile.compile(str(vdc), doraise=True)
print("[✓] Wired :8365 PC GFX Compression Deck into watchdog & VDC portal")
