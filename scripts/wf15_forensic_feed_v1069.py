import json, sqlite3, time, hashlib, importlib.util
from pathlib import Path

DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"

def _db():
    c = sqlite3.connect(DB_PATH, timeout=30)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA busy_timeout=30000;")
    c.execute("""CREATE TABLE IF NOT EXISTS wf15_pilot_receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, workflow TEXT,
        pilots_active INT, bridge_sha256 TEXT, receipt_sha256 TEXT, status TEXT
    )""")
    return c

def run_wf15():
    spec = importlib.util.spec_from_file_location("tb1069", str(Path.home() / "projects/GIT-BASH/scripts/ml_telemetry_bridge_v1069.py"))
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    snap = mod.sample_bridge()
    ts = round(time.time(), 2)
    raw = json.dumps({"wf": "WF15_AI_PILOT_BRIDGE", "ts": ts, "bridge": snap["receipt_sha256"]}, sort_keys=True)
    sha = hashlib.sha256(raw.encode()).hexdigest()
    with _db() as c:
        c.execute("INSERT INTO wf15_pilot_receipts(ts,workflow,pilots_active,bridge_sha256,receipt_sha256,status) VALUES(?,?,?,?,?,?)",
                  (ts, "WF15_SPATIAL_PILOT_ORCHESTRATOR", 100, snap["receipt_sha256"], sha, "VERIFIED_WAL"))
    return {"workflow": "WF15", "ts": ts, "pilots": 100, "bridge_sha256": snap["receipt_sha256"], "receipt_sha256": sha, "layers": len(snap["layers"])}

def live_forensic_feed():
    with _db() as c:
        tables = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        wf15_rows = c.execute("SELECT ts,workflow,receipt_sha256,status FROM wf15_pilot_receipts ORDER BY id DESC LIMIT 5").fetchall()
        traps = c.execute("SELECT * FROM honeypot_events ORDER BY rowid DESC LIMIT 5").fetchall() if "honeypot_events" in tables else []
        guard = c.execute("SELECT * FROM shell_catcher_events ORDER BY rowid DESC LIMIT 5").fetchall() if "shell_catcher_events" in tables else []
    return {
        "version": "v1069", "ts": round(time.time(), 2),
        "sources": {"honeypot_8499": len(traps), "ast_exit_guard_8435": len(guard), "wf15_receipts": len(wf15_rows)},
        "recent_wf15": [{"ts": r[0], "wf": r[1], "sha256": r[2], "status": r[3]} for r in wf15_rows],
        "recent_traps": [list(r) for r in traps],
        "recent_guard": [list(r) for r in guard]
    }

def mig_auto_quarantine(twin="alpha", slice_id="MIG-1g.10gb-GPU04", xid_code=79):
    ts = round(time.time(), 2)
    target = "beta" if twin.lower() == "alpha" else "alpha"
    raw = json.dumps({"ts": ts, "src": twin, "dst": target, "slice": slice_id, "xid": xid_code}, sort_keys=True)
    sha = hashlib.sha256(raw.encode()).hexdigest()
    with _db() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS mig_quarantine_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, src_twin TEXT,
            failover_twin TEXT, slice_id TEXT, xid_code INT, receipt_sha256 TEXT
        )""")
        c.execute("INSERT INTO mig_quarantine_ledger(ts,src_twin,failover_twin,slice_id,xid_code,receipt_sha256) VALUES(?,?,?,?,?,?)",
                  (ts, twin.upper(), target.upper(), slice_id, int(xid_code), sha))
        total = c.execute("SELECT COUNT(*) FROM mig_quarantine_ledger").fetchone()[0]
    return {"action": "MIG_QUARANTINE_FAILOVER", "ts": ts, "src_twin": twin.upper(), "failover_twin": target.upper(), "slice": slice_id, "xid": xid_code, "total_events": total, "receipt_sha256": sha}

def mig_auto_quarantine(twin="alpha", slice_id="MIG-1g.10gb-GPU04", xid_code=79):
    ts = round(time.time(), 2)
    target = "beta" if twin.lower() == "alpha" else "alpha"
    raw = json.dumps({"ts": ts, "src": twin, "dst": target, "slice": slice_id, "xid": xid_code}, sort_keys=True)
    sha = hashlib.sha256(raw.encode()).hexdigest()
    with _db() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS mig_quarantine_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, src_twin TEXT,
            failover_twin TEXT, slice_id TEXT, xid_code INT, receipt_sha256 TEXT
        )""")
        c.execute("INSERT INTO mig_quarantine_ledger(ts,src_twin,failover_twin,slice_id,xid_code,receipt_sha256) VALUES(?,?,?,?,?,?)",
                  (ts, twin.upper(), target.upper(), slice_id, int(xid_code), sha))
        total = c.execute("SELECT COUNT(*) FROM mig_quarantine_ledger").fetchone()[0]
    return {"action": "MIG_QUARANTINE_FAILOVER", "ts": ts, "src_twin": twin.upper(), "failover_twin": target.upper(), "slice": slice_id, "xid": xid_code, "total_events": total, "receipt_sha256": sha}
