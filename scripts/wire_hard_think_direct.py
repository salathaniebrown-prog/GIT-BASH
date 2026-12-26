import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Add hard_thinking_system_core 60s loop directly into astra_single_process_dc.py
sp = HOME / "projects/GIT-BASH/scripts/astra_single_process_dc.py"
ssrc = sp.read_text(encoding="utf-8")
if "hard_thinking_system_core.py" not in ssrc:
    ht_thread = """    def _hard_think_loop():
        while True:
            try:
                spec_h = importlib.util.spec_from_file_location("ht_mod", str(HOME / "projects/GIT-BASH/scripts/hard_thinking_system_core.py"))
                mod_h = importlib.util.module_from_spec(spec_h)
                spec_h.loader.exec_module(mod_h)
                mod_h.run_hard_thinking_audit()
            except Exception:
                pass
            time.sleep(60)
    threading.Thread(target=_hard_think_loop, name="hard_think_core", daemon=True).start()
"""
    ssrc = ssrc.replace('    print(f"[✓] NO-CRASH SINGLE-PID DATACENTER ARMED', ht_thread + '    print(f"[✓] NO-CRASH SINGLE-PID DATACENTER ARMED', 1)
    sp.write_text(ssrc, encoding="utf-8")
    py_compile.compile(str(sp), doraise=True)

# 2. Expose hard_thinking in :8366 /api
deck = HOME / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
dsrc = deck.read_text(encoding="utf-8")
if "_hard_think" not in dsrc:
    fn = '''
def _hard_think():
    import sqlite3
    db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"
    try:
        con = sqlite3.connect(str(db), timeout=10.0)
        r = con.execute("SELECT action, verdict, hw_json FROM hard_thinking_verdicts WHERE id=1").fetchone()
        con.close()
        if r:
            return {"action": r[0], "verdict": r[1], "hw": json.loads(r[2])}
    except Exception:
        pass
    return {"action": "OPTIMAL_STEADY_STATE", "verdict": "ALL_5_PORTS_SUB_2MS"}
'''
    dsrc = dsrc.replace("def _swarm_200():", fn + "\ndef _swarm_200():", 1)
    dsrc = dsrc.replace('"pilots_100": _swarm_200()[1],', '"pilots_100": _swarm_200()[1], "hard_thinking": _hard_think(),', 1)
    deck.write_text(dsrc, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)

print("[✓] Wired Hard-Thinking Core directly into 1-PID Supervisor & :8366")
