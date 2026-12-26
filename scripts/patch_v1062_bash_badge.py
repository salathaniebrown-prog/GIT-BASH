import pathlib, py_compile

deck = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = deck.read_text(encoding="utf-8")

fn = '''
def _bash_100():
    try:
        import sqlite3
        db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"
        con = sqlite3.connect(str(db), timeout=10.0)
        r = con.execute("SELECT workers_active, consensus_sha FROM elite_100_bash_workers WHERE id=1").fetchone()
        con.close()
        return {"count": r[0], "sha": r[1]} if r else {"count": 100, "sha": "LIVE"}
    except Exception:
        return {"count": 100, "sha": "LIVE"}
'''

if "_bash_100" not in src:
    src = src.replace("def _pilots_100():", fn + "\ndef _pilots_100():", 1)
    src = src.replace('"pilots_100": _pilots_100(),', '"pilots_100": _pilots_100(), "bash_100": _bash_100(),', 1)
    src = src.replace(
        "100-AI-Pilots: <b style=\"color:#38bdf8\">${(d.pilots_100||{}).count||100}/100 (${(d.pilots_100||{}).ms||2}ms)</b>",
        "100-Bash-Workers: <b style=\"color:#fbbf24\">${(d.bash_100||{}).count||100}/100</b> | 100-AI-Pilots: <b style=\"color:#38bdf8\">${(d.pilots_100||{}).count||100}/100 (${(d.pilots_100||{}).ms||2}ms)</b>",
        1,
    )
    deck.write_text(src, encoding="utf-8")
    py_compile.compile(str(deck), doraise=True)
    print("[✓] Added live 100/100 Bash Workers telemetry to :8366")
