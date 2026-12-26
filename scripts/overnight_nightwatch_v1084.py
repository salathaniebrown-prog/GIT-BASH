import importlib.util, json, sqlite3, time, hashlib
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
SCRIPTS = Path.home() / "projects/GIT-BASH/scripts"
def _ram_mb():
    try:
        for l in Path("/proc/meminfo").read_text().splitlines():
            if l.startswith("MemAvailable:"): return int(l.split()[1]) // 1024
    except Exception: pass
    return 2048
def run_nightwatch_sweep():
    ts = round(time.time(), 2)
    ram = _ram_mb()
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA journal_mode=WAL;"); c.execute("PRAGMA busy_timeout=30000;")
        c.execute("PRAGMA wal_checkpoint(PASSIVE);")
        c.execute("CREATE TABLE IF NOT EXISTS overnight_nightwatch_v1084 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, free_ram_mb INT, tunnels_ok INT, rpc_chains INT, settled_usd REAL, receipt_sha256 TEXT)")
    tuns = 0; chains = 0; usd = 0.0
    try:
        sp = importlib.util.spec_from_file_location("th", str(SCRIPTS / "tunnel_healer_sse_v1083.py"))
        m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
        tuns = m.heal_encrypted_tunnels().get("active_tunnels", 0)
    except Exception: pass
    if ram >= 650:
        try:
            sp2 = importlib.util.spec_from_file_location("mc", str(SCRIPTS / "multichain_rpc_depin_v1080.py"))
            m2 = importlib.util.module_from_spec(sp2); sp2.loader.exec_module(m2)
            chains = len(m2.poll_multichain_rpc().get("chains", []))
        except Exception: pass
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA busy_timeout=30000;")
        tables = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if "noncustodial_payouts_v1079" in tables:
            usd = round(c.execute("SELECT COALESCE(SUM(usd_est),0) FROM noncustodial_payouts_v1079").fetchone()[0], 2)
        sha = hashlib.sha256(json.dumps({"ts": ts, "ram": ram, "tuns": tuns, "chains": chains, "usd": usd}, sort_keys=True).encode()).hexdigest()
        c.execute("INSERT INTO overnight_nightwatch_v1084(ts,free_ram_mb,tunnels_ok,rpc_chains,settled_usd,receipt_sha256) VALUES(?,?,?,?,?,?)", (ts, ram, tuns, chains, usd, sha))
        sweeps = c.execute("SELECT COUNT(*) FROM overnight_nightwatch_v1084").fetchone()[0]
    return {"version": "v1084", "mode": "OVERNIGHT_AUTONOMOUS_GUARD", "ts": ts, "free_ram_mb": ram, "tunnels_healthy": tuns, "rpc_chains_polled": chains, "noncustodial_settled_usd": usd, "total_sweeps": sweeps, "receipt_sha256": sha}
