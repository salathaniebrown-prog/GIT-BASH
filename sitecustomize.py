import sqlite3

_orig_connect = sqlite3.connect

def _safe_connect(*args, **kwargs):
    kwargs.setdefault("timeout", 30.0)
    conn = _orig_connect(*args, **kwargs)
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA busy_timeout=30000;")
    except Exception:
        pass
    return conn

sqlite3.connect = _safe_connect
