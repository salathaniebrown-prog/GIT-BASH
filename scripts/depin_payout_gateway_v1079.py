import json, sqlite3, time, hashlib
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
DEFAULT_WALLET = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"
def _db():
    c = sqlite3.connect(DB_PATH, timeout=30)
    c.execute("PRAGMA journal_mode=WAL;"); c.execute("PRAGMA busy_timeout=30000;")
    c.execute("CREATE TABLE IF NOT EXISTS depin_compute_leases_v1079 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, protocol TEXT, node_cn TEXT, twin_site TEXT, gpu_tier TEXT, rate_usd_hr REAL, chain TEXT, payout_wallet TEXT, status TEXT, receipt_sha256 TEXT)")
    c.execute("CREATE TABLE IF NOT EXISTS noncustodial_payouts_v1079 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, chain TEXT, token TEXT, amount REAL, usd_est REAL, wallet TEXT, tx_ref TEXT, receipt_sha256 TEXT)")
    return c
def register_depin_lease(protocol="AKASH-DEPIN", node="NODE-01", gpu_tier="H100-MIG-80G", rate=2.45, chain="BASE-ETH", wallet=DEFAULT_WALLET):
    ts = round(time.time(), 2); cn = node.upper()
    site = "ALPHA" if (int(cn.split("-")[1]) <= 15 if "-" in cn and cn.split("-")[1].isdigit() else True) else "BETA"
    sha = hashlib.sha256(json.dumps({"ts": ts, "protocol": protocol, "node": cn, "rate": rate, "chain": chain, "wallet": wallet}, sort_keys=True).encode()).hexdigest()
    with _db() as c:
        c.execute("INSERT INTO depin_compute_leases_v1079(ts,protocol,node_cn,twin_site,gpu_tier,rate_usd_hr,chain,payout_wallet,status,receipt_sha256) VALUES(?,?,?,?,?,?,?,?,?,?)", (ts, protocol.upper(), cn, site, gpu_tier, float(rate), chain.upper(), wallet, "ACTIVE_NONCUSTODIAL", sha))
        active = c.execute("SELECT COUNT(*) FROM depin_compute_leases_v1079 WHERE status=?", ("ACTIVE_NONCUSTODIAL",)).fetchone()[0]
        rev = c.execute("SELECT COALESCE(SUM(rate_usd_hr),0) FROM depin_compute_leases_v1079 WHERE status=?", ("ACTIVE_NONCUSTODIAL",)).fetchone()[0]
    return {"version": "v1079", "action": "DEPIN_LEASE_REGISTERED", "protocol": protocol.upper(), "node": cn, "site": site, "rate_usd_hr": rate, "chain": chain.upper(), "wallet": wallet, "active_leases": active, "cluster_usd_hr": round(rev, 2), "receipt_sha256": sha}
def record_noncustodial_payout(chain="BASE-ETH", token="USDC", amount=48.50, usd_est=48.50, wallet=DEFAULT_WALLET, tx_ref="AUTO-GATEWAY-SETTLE"):
    ts = round(time.time(), 2)
    sha = hashlib.sha256(json.dumps({"ts": ts, "chain": chain, "token": token, "amount": amount, "wallet": wallet, "tx_ref": tx_ref}, sort_keys=True).encode()).hexdigest()
    with _db() as c:
        c.execute("INSERT INTO noncustodial_payouts_v1079(ts,chain,token,amount,usd_est,wallet,tx_ref,receipt_sha256) VALUES(?,?,?,?,?,?,?,?)", (ts, chain.upper(), token.upper(), float(amount), float(usd_est), wallet, tx_ref, sha))
        tot = c.execute("SELECT COALESCE(SUM(usd_est),0) FROM noncustodial_payouts_v1079").fetchone()[0]
        cnt = c.execute("SELECT COUNT(*) FROM noncustodial_payouts_v1079").fetchone()[0]
    return {"version": "v1079", "action": "NONCUSTODIAL_PAYOUT_LOGGED", "chain": chain.upper(), "token": token.upper(), "amount": amount, "wallet": wallet, "payout_count": cnt, "total_settled_usd": round(tot, 2), "receipt_sha256": sha}
def depin_summary():
    with _db() as c:
        l = c.execute("SELECT COUNT(*), COALESCE(SUM(rate_usd_hr),0) FROM depin_compute_leases_v1079 WHERE status=?", ("ACTIVE_NONCUSTODIAL",)).fetchone()
        p = c.execute("SELECT COUNT(*), COALESCE(SUM(usd_est),0) FROM noncustodial_payouts_v1079").fetchone()
    return {"version": "v1079", "wallet": DEFAULT_WALLET, "active_leases": l[0], "cluster_usd_hr": round(l[1], 2), "payouts_count": p[0], "total_settled_usd": round(p[1], 2)}
