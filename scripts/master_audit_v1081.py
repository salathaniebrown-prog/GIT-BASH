import json, sqlite3, time, hashlib
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
def unified_audit():
    ts = round(time.time(), 2)
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA busy_timeout=30000;")
        tables = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        ad_cnt = c.execute("SELECT COUNT(*) FROM ad_directory_objects").fetchone()[0] if "ad_directory_objects" in tables else 0
        tgts = c.execute("SELECT COUNT(*) FROM ad_kerberos_tickets").fetchone()[0] if "ad_kerberos_tickets" in tables else 0
        online = c.execute("SELECT COUNT(*) FROM ad_lan_heartbeats_v1077 WHERE ? - last_seen <= 120", (ts,)).fetchone()[0] if "ad_lan_heartbeats_v1077" in tables else 0
        leases = c.execute("SELECT COUNT(*), COALESCE(SUM(rate_usd_hr),0) FROM depin_compute_leases_v1079").fetchone() if "depin_compute_leases_v1079" in tables else (0, 0.0)
        settled = c.execute("SELECT COALESCE(SUM(usd_est),0) FROM noncustodial_payouts_v1079").fetchone()[0] if "noncustodial_payouts_v1079" in tables else 0.0
        rpcs = c.execute("SELECT chain,native_bal,height FROM (SELECT chain,native_bal,block_or_slot AS height,id FROM multichain_rpc_snapshots_v1080 ORDER BY id DESC) GROUP BY chain").fetchall() if "multichain_rpc_snapshots_v1080" in tables else []
    res = {"version": "v1081", "ts": ts, "realm": "ASTRA.ALSTRA.LOCAL", "ad_objects": ad_cnt, "kerberos_tgts": tgts, "lan_online_nodes": online, "depin_active_leases": leases[0], "depin_usd_hr": round(leases[1], 2), "noncustodial_settled_usd": round(settled, 2), "rpc_balances": {r[0]: {"bal": r[1], "height": r[2]} for r in rpcs}}
    res["receipt_sha256"] = hashlib.sha256(json.dumps(res, sort_keys=True).encode()).hexdigest()
    return res
