import os, pathlib, sqlite3

HOME = pathlib.Path.home()
DB_PATH = HOME / "projects/GIT-BASH/astra_datalab.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

# 1. Initialize WAL-mode SQLite table for Shell Catcher exit traps
con = sqlite3.connect(str(DB_PATH))
con.execute("PRAGMA journal_mode=WAL;")
con.execute("""
CREATE TABLE IF NOT EXISTS shell_catcher_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts TEXT NOT NULL,
    session_id TEXT NOT NULL,
    exit_code INTEGER NOT NULL,
    cwd TEXT NOT NULL,
    cmd TEXT NOT NULL
);
""")
con.execute("CREATE INDEX IF NOT EXISTS idx_sc_ts ON shell_catcher_events(id DESC);")
con.commit()
con.close()

# 2. Create fast CLI logger invoked by bash/zsh PROMPT_COMMAND / precmd
logger_path = HOME / "projects/shell-catcher/scripts/log_exit_event.py"
logger_code = '''#!/usr/bin/env python3
import datetime, os, pathlib, sqlite3, sys

if len(sys.argv) < 4:
    sys.exit(0)

try:
    code = int(sys.argv[1])
except ValueError:
    sys.exit(0)

if code == 0 or code == 130:
    sys.exit(0)

cwd = sys.argv[2][:180]
cmd = " ".join(sys.argv[3:])[:240]
sid = os.environ.get("SC_SESSION_ID", "SHC-6D634848")
ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
db = pathlib.Path.home() / "projects/GIT-BASH/astra_datalab.db"

try:
    con = sqlite3.connect(str(db), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute(
        "INSERT INTO shell_catcher_events (ts, session_id, exit_code, cwd, cmd) VALUES (?, ?, ?, ?, ?)",
        (ts, sid, code, cwd, cmd),
    )
    con.execute("DELETE FROM shell_catcher_events WHERE id NOT IN (SELECT id FROM shell_catcher_events ORDER BY id DESC LIMIT 200);")
    con.commit()
    con.close()
except Exception:
    pass
'''
logger_path.write_text(logger_code, encoding="utf-8")
os.chmod(logger_path, 0o755)

# 3. Update shell_catcher_guard.py to include recent SQLite exit traps in JSON output
guard_path = HOME / "projects/shell-catcher/scripts/shell_catcher_guard.py"
g_src = guard_path.read_text(encoding="utf-8")

sqlite_reader = '''
def get_recent_exit_traps(limit=8):
    db = HOME / "projects/GIT-BASH/astra_datalab.db"
    if not db.exists():
        return []
    try:
        import sqlite3
        con = sqlite3.connect(str(db), timeout=10.0)
        rows = con.execute(
            "SELECT ts, session_id, exit_code, cwd, cmd FROM shell_catcher_events ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        con.close()
        return [
            {"ts": r[0], "session": r[1], "exit_code": r[2], "cwd": r[3].replace(str(HOME), "~"), "cmd": r[4]}
            for r in rows
        ]
    except Exception:
        return []
'''

if "def get_recent_exit_traps" not in g_src:
    g_src = g_src.replace("def scan_5_repos():", sqlite_reader + "\ndef scan_5_repos():", 1)
    g_src = g_src.replace(
        '"alerts": findings[:15],',
        '"alerts": findings[:15],\n        "exit_traps": get_recent_exit_traps(8),',
        1,
    )
    guard_path.write_text(g_src, encoding="utf-8")

# 4. Upgrade :8435 HTML dashboard to render live SQLite exit-code table
mesh_path = HOME / "projects/GIT-BASH/mcp-servers/hypervisor_artifact_mesh_8435.py"
m_src = mesh_path.read_text(encoding="utf-8")

trap_table_html = '''<div id="scStatus" style="font-size:11px;margin-top:4px;color:#cbd5e1">Scanning 5 repositories...</div>
<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:11px">
<thead><tr style="color:#f43f5e;border-bottom:1px solid #3f1d2e;text-align:left"><th>TIME (UTC)</th><th>EXIT</th><th>DIR</th><th>COMMAND</th></tr></thead>
<tbody id="scTrapTbl"><tr><td colspan="4">No non-zero exits trapped yet.</td></tr></tbody></table>'''

trap_table_js = '''
const scTbl = document.getElementById('scTrapTbl');
if (scTbl && Array.isArray(sc.exit_traps)) {
  scTbl.innerHTML = sc.exit_traps.length
    ? sc.exit_traps.map(t => `<tr style="border-bottom:1px solid #271520"><td>${t.ts}</td><td style="color:#fb7185"><b>${t.exit_code}</b></td><td><code>${t.cwd}</code></td><td><code>${t.cmd}</code></td></tr>`).join('')
    : '<tr><td colspan="4">No non-zero exits trapped yet.</td></tr>';
}
'''

if 'id="scTrapTbl"' not in m_src:
    m_src = m_src.replace('<div id="scStatus" style="font-size:11px;margin-top:4px;color:#cbd5e1">Scanning 5 repositories...</div>', trap_table_html, 1)
    m_src = m_src.replace("const vt = document.getElementById('vaultTbl');", trap_table_js + "\nconst vt = document.getElementById('vaultTbl');", 1)
    mesh_path.write_text(m_src, encoding="utf-8")

print("[✓] Wired SQLite WAL exit-trap ledger + :8435 live table")
