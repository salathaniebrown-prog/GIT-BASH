import pathlib, py_compile

HOME = pathlib.Path.home()
sp = HOME / "projects/GIT-BASH/scripts/astra_single_process_dc.py"
src = sp.read_text(encoding="utf-8")

if "elite_100_bash_pilots.sh" not in src:
    loop_code = """    def _bash_100_loop():
        while True:
            try:
                subprocess.run(["bash", str(HOME / "projects/GIT-BASH/scripts/elite_100_bash_pilots.sh")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            except Exception:
                pass
            time.sleep(30)
    threading.Thread(target=_bash_100_loop, name="bash_100_workers", daemon=True).start()
"""
    src = src.replace('    print(f"[✓] NO-CRASH SINGLE-PID DATACENTER ARMED', loop_code + '    print(f"[✓] NO-CRASH SINGLE-PID DATACENTER ARMED', 1)
    sp.write_text(src, encoding="utf-8")
    py_compile.compile(str(sp), doraise=True)
    print("[✓] Wired 24/7/365 100-Bash-Worker loop into Single-PID Datacenter Supervisor")
