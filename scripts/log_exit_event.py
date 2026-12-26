#!/usr/bin/env python3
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
