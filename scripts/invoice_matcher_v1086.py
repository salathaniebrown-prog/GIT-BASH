import importlib.util, json, sqlite3, time, hashlib
from pathlib import Path
DB_PATH = Path.home() / "projects/GIT-BASH/astra_datalab.db"
SCRIPTS = Path.home() / "projects/GIT-BASH/scripts"
PRICES = {"BASE": 3200.0, "ETHEREUM": 3200.0, "SOLANA": 185.0, "USDC": 1.0}
def match_and_settle_invoices(force_tx_ref=""):
    ts = round(time.time(), 2)
    try:
        sp = importlib.util.spec_from_file_location("mc", str(SCRIPTS / "multichain_rpc_depin_v1080.py"))
        mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
        rpc_res = mod.poll_multichain_rpc()
    except Exception:
        rpc_res = {"chains": []}
    matched = []
    with sqlite3.connect(DB_PATH, timeout=30) as c:
        c.execute("PRAGMA journal_mode=WAL;"); c.execute("PRAGMA busy_timeout=30000;")
        c.execute("CREATE TABLE IF NOT EXISTS compute_invoices_v1085 (invoice_id TEXT PRIMARY KEY, ts REAL, client_org TEXT, gpu_hours REAL, usd_amount REAL, chain TEXT, token TEXT, pay_to_wallet TEXT, status TEXT, receipt_sha256 TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS invoice_settlements_v1086 (id INTEGER PRIMARY KEY AUTOINCREMENT, ts REAL, invoice_id TEXT, chain TEXT, token TEXT, usd_settled REAL, tx_ref TEXT, receipt_sha256 TEXT)")
        open_invs = c.execute("SELECT invoice_id, client_org, usd_amount, chain, token, pay_to_wallet FROM compute_invoices_v1085 WHERE status=? ORDER BY ts ASC", ("AWAITING_NONCUSTODIAL_TX",)).fetchall()
        deltas = {ch["chain"].upper(): round(ch.get("delta_credited", 0.0) * PRICES.get(ch["chain"].upper(), 1.0), 2) for ch in rpc_res.get("chains", [])}
        for inv_id, client, usd_due, chain, token, wallet in open_invs:
            ch = chain.upper()
            avail = deltas.get(ch, 0.0)
            tx = force_tx_ref if force_tx_ref else (f"RPC-MATCH-{ch}-{int(ts)}" if avail >= usd_due else "")
            if tx:
                if not force_tx_ref: deltas[ch] = round(max(0.0, avail - usd_due), 2)
                sha = hashlib.sha256(json.dumps({"ts": ts, "inv": inv_id, "usd": usd_due, "tx": tx, "wallet": wallet}, sort_keys=True).encode()).hexdigest()
                c.execute("UPDATE compute_invoices_v1085 SET status=?, receipt_sha256=? WHERE invoice_id=?", ("PAID_ONCHAIN", sha, inv_id))
                c.execute("INSERT INTO invoice_settlements_v1086(ts,invoice_id,chain,token,usd_settled,tx_ref,receipt_sha256) VALUES(?,?,?,?,?,?,?)", (ts, inv_id, ch, token, usd_due, tx, sha))
                matched.append({"invoice_id": inv_id, "client": client, "chain": ch, "usd_settled": usd_due, "tx_ref": tx, "status": "PAID_ONCHAIN", "receipt_sha256": sha[:16]})
                if force_tx_ref: break
        still_open = c.execute("SELECT COUNT(*) FROM compute_invoices_v1085 WHERE status=?", ("AWAITING_NONCUSTODIAL_TX",)).fetchone()[0]
        paid_total = c.execute("SELECT COUNT(*) FROM compute_invoices_v1085 WHERE status=?", ("PAID_ONCHAIN",)).fetchone()[0]
    batch_sha = hashlib.sha256(json.dumps({"ts": ts, "matched": len(matched), "paid_total": paid_total}, sort_keys=True).encode()).hexdigest()
    return {"version": "v1086", "ts": ts, "newly_settled": len(matched), "matched_invoices": matched, "open_invoices": still_open, "total_paid_onchain": paid_total, "rpc_deltas_usd": deltas, "receipt_sha256": batch_sha}
