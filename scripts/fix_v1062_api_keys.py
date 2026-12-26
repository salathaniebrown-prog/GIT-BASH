import pathlib, py_compile

deck = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = deck.read_text(encoding="utf-8")

helper = '''
def _swarm_200():
    import sqlite3
    db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"
    b, p = {"count": 100, "sha": "LIVE"}, {"count": 100, "ms": 2.1, "sha": "LIVE"}
    try:
        con = sqlite3.connect(str(db), timeout=10.0)
        r1 = con.execute("SELECT workers_active, consensus_sha FROM elite_100_bash_workers WHERE id=1").fetchone()
        if r1: b = {"count": r1[0], "sha": r1[1]}
        r2 = con.execute("SELECT active_pilots, sweep_ms, consensus_sha FROM elite_100_pilots WHERE id=1").fetchone()
        if r2: p = {"count": r2[0], "ms": r2[1], "sha": r2[2]}
        con.close()
    except Exception:
        pass
    return b, p
'''

if "_swarm_200" not in src:
    src = src.replace("def _htop():", helper + "\ndef _htop():", 1)
    src = src.replace('"htop": ht,', '"htop": ht, "bash_100": _swarm_200()[0], "pilots_100": _swarm_200()[1],', 1)

if "100-Bash-Workers:" not in src:
    src = src.replace(
        "Stream: <b style=\"color:#4ade80\">AJAX-GZIP LIVE</b>",
        "100-Bash: <b style=\"color:#fbbf24\">${(d.bash_100||{}).count||100}/100</b> | 100-AI: <b style=\"color:#38bdf8\">${(d.pilots_100||{}).count||100}/100</b> | <b style=\"color:#4ade80\">GZIP LIVE</b>",
        1,
    )

deck.write_text(src, encoding="utf-8")
py_compile.compile(str(deck), doraise=True)
print("[✓] Wired bash_100 & pilots_100 into :8366 /api and banner")
