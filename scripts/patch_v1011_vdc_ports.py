import pathlib, py_compile

wd = pathlib.Path.home() / "projects/GIT-BASH/scripts/master_watchdog_v996.py"
src = wd.read_text(encoding="utf-8")

hook = '''
def _ensure_vdc_portals():
    import pathlib, socket, subprocess
    portal = str(pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/vdc_chrome_portal.py")
    for pt in (8350, 8355):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", pt)) != 0:
                subprocess.Popen(["python3", "-Ou", portal, str(pt)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
'''

if "_ensure_vdc_portals" not in src:
    src = hook + "\n" + src
    src = src.replace("_ensure_honeypot_8499()", "_ensure_honeypot_8499()\n        _ensure_vdc_portals()", 1)
    wd.write_text(src, encoding="utf-8")
    py_compile.compile(str(wd), doraise=True)
    print("[✓] Wired :8350 and :8355 Virtual Datacenter Chrome portals into watchdog")
