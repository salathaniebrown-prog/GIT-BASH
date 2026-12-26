import pathlib, py_compile

wd = pathlib.Path.home() / "projects/GIT-BASH/scripts/master_watchdog_v996.py"
src = wd.read_text(encoding="utf-8")

hook = '''
def _ensure_honeypot_8499():
    import pathlib, socket, subprocess
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", 8499)) != 0:
            hp = str(pathlib.Path.home() / "projects/shell-catcher/scripts/honeypot_8499.py")
            subprocess.Popen(["python3", "-Ou", hp], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
'''

if "_ensure_honeypot_8499" not in src:
    src = hook + "\n" + src
    src = src.replace("time.sleep(", "_ensure_honeypot_8499()\n        time.sleep(", 1)
    wd.write_text(src, encoding="utf-8")
    py_compile.compile(str(wd), doraise=True)
    print("[✓] Wired :8499 honeypot auto-restart into watchdog")
