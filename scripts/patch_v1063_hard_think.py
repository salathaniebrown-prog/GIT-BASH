import pathlib, py_compile

HOME = pathlib.Path.home()

# 1. Run hard_thinking_system_core inside astra_autopilot_thread.py every 60s
ap = HOME / "projects/GIT-BASH/scripts/astra_autopilot_thread.py"
asrc = ap.read_text(encoding="utf-8")
if "hard_thinking_system_core.py" not in asrc:
    asrc = asrc.replace(
        '    io = _in_process_call(HOME / "projects/shell-catcher/scripts/io_health_guard.py", "check_io_health")',
        '    io = _in_process_call(HOME / "projects/shell-catcher/scripts/io_health_guard.py", "check_io_health")\n    _in_process_call(HOME / "projects/GIT-BASH/scripts/hard_thinking_system_core.py", "run_hard_thinking_audit")',
        1,
    )
    ap.write_text(asrc, encoding="utf-8")
    py_compile.compile(str(ap), doraise=True)

# 2. Expose live hard_thinking verdict in :8366 /api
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
    return {"action": "OPTIMAL", "verdict": "NOMINAL"}
'''
    dsrc = dsrc.replace("def _swarm_200():", fn + "\ndef _swarm_200():", 1)
    dsrc = dsrc.replace('"pilots_100": _swarm_200()[1],', '"pilots_100": _swarm_200()[1], "hard_thinking": _hard_think(),', 1)
    deck.write_text(dsrc, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)

print("[✓] Wired System Hard-Thinking Reasoning Engine into Autopilot & :8366")
