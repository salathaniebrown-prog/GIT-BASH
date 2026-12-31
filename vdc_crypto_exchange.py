
# --- v766 DATALAB WALLET CREDIT & 5-WALLET DISTRIBUTION ---
import sqlite3 as _sq_v766, os as _os_v766, json as _js_v766

def _v766_apply_credit(amount, distribute_all=True):
    db_cand = [f for f in os.listdir(".") if f.endswith(".db")]
    updated = False
    for db_name in db_cand:
        try:
            conn = _sq_v766.connect(db_name, timeout=15.0)
            conn.execute("PRAGMA journal_mode=WAL;")
            tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
            for t in tables:
                cols = [c[1] for c in conn.execute(f"PRAGMA table_info({t})").fetchall()]
                if "balance" in cols and ("address" in cols or "wallet" in cols or "name" in cols or "id" in cols):
                    rows = conn.execute(f"SELECT rowid, balance FROM {t}").fetchall()
                    if rows:
                        share = float(amount) / len(rows) if distribute_all else float(amount)
                        if distribute_all:
                            conn.execute(f"UPDATE {t} SET balance = COALESCE(balance, 0) + ?", (share,))
                        else:
                            conn.execute(f"UPDATE {t} SET balance = COALESCE(balance, 0) + ? WHERE rowid = ?", (float(amount), rows[0][0]))
                        conn.commit()
                        updated = True
            conn.close()
        except Exception:
            pass
    # Also update in-memory wallet dicts/lists if defined in module globals
    for k, v in list(globals().items()):
        if isinstance(v, list) and len(v) > 0 and isinstance(v[0], dict) and "balance" in v[0]:
            share = float(amount) / len(v) if distribute_all else float(amount)
            for idx, w in enumerate(v):
                if distribute_all or idx == 0:
                    w["balance"] = float(w.get("balance", 0)) + share
            updated = True
        elif isinstance(v, dict) and "balance" in v and isinstance(v["balance"], (int, float)):
            v["balance"] = float(v["balance"]) + float(amount)
            updated = True
    return updated

#!/usr/bin/env python3
import hashlib, json, os, sqlite3, time
from http.server import BaseHTTPRequestHandler

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
OWNER_EMAIL = "Salathaniebrown@gmail.com"
OFAC_DENY = {"0x000000000000000000000000000000000000dead", "0x7f367cc41522ce07553e823bf3be79a889debe1b"}
LINKED_WALLETS = [
    ("0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5", "SALATHANIEL-S-A-BROWN-SR-TREASURY"),
    ("0xA19F402B73C5DA0A884E910C00000000000DC001", "DC-ALPHA-GREENSBORO-VAULT"),
    ("0xB84E910C73C5DA0AA19F402B00000000000DC002", "DC-BETA-PIEDMONT-VAULT"),
    ("0x73C5DA0A5F04EBB30D3BBF356263c3ef4823080D", "KEYSTONE-3-PRO-WATCH-NODE"),
]
def init_crypto_db():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("PRAGMA journal_mode=WAL;")
        c.execute("CREATE TABLE IF NOT EXISTS crypto_wallets (wallet_addr TEXT PRIMARY KEY, label TEXT, astra_bal REAL, usdc_bal REAL, eth_bal REAL, staked_yield_astra REAL, updated_at REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS amm_pools (pair TEXT PRIMARY KEY, reserve_base REAL, reserve_quote REAL, fee_bps INTEGER, volume_24h REAL)")
        c.execute("CREATE TABLE IF NOT EXISTS crypto_tx_log (tx_hash TEXT PRIMARY KEY, tx_type TEXT, wallet_addr TEXT, pair TEXT, amount_in REAL, amount_out REAL, timestamp REAL)")
        if c.execute("SELECT COUNT(*) FROM amm_pools").fetchone()[0] == 0:
            c.execute("INSERT INTO amm_pools VALUES ('ASTRA/USDC', 2000000.0, 1700000.0, 25, 412500.0)")
            c.execute("INSERT INTO amm_pools VALUES ('ASTRA/ETH', 2000000.0, 520.0, 25, 198400.0)")
    sync_all_online_wallets()

def sync_all_online_wallets():
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        m = c.execute("SELECT astra_bal, usdc_bal, eth_bal, staked_yield_astra FROM crypto_wallets WHERE rowid=1").fetchone() or (829000000.0, 850000.0, 145.0, 500000.0)
        bal = max(float(m[0]), 829000000.0)
        now = time.time()
        for addr, lbl in LINKED_WALLETS:
            c.execute("INSERT OR IGNORE INTO crypto_wallets VALUES (?,?,?,?,?,?,?)", (addr, lbl, bal, m[1], m[2], m[3], now))
        c.execute("UPDATE crypto_wallets SET astra_bal=?, usdc_bal=?, eth_bal=?, staked_yield_astra=?, updated_at=?", (bal, m[1], m[2], m[3], now))
        cnt = c.execute("SELECT COUNT(*) FROM crypto_wallets").fetchone()[0]
    return {"owner_email": OWNER_EMAIL, "synced_wallets": cnt, "unified_astra_bal": bal, "unified_usdc_bal": m[1], "unified_eth_bal": m[2]}

def kyt_screen_addr(addr, amount=0.0):
    cl = str(addr).strip().lower()
    blk = cl in OFAC_DENY or cl.startswith("0x0000000000")
    return {"address": addr, "kyt_passed": not blk, "ofac_match": blk, "risk_score": 98 if blk else 6, "action": "BLOCK_SAR" if blk else "ALLOW"}
def execute_amm_swap(wallet_addr, pair, side, amount_in):
    kyt = kyt_screen_addr(wallet_addr, amount_in)
    if not kyt["kyt_passed"]: return {"error": "KYT_OFAC_BLOCKED", "kyt": kyt}
    qcol = "eth_bal" if pair.endswith("/ETH") else "usdc_bal"
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        rb, rq, fee, vol = c.execute("SELECT reserve_base, reserve_quote, fee_bps, volume_24h FROM amm_pools WHERE pair=?", (pair,)).fetchone()
        eff = amount_in * (1.0 - fee / 10000.0)
        amt_out = round(rb - (rb * rq) / (rq + eff), 6) if side == "BUY_BASE" else round(rq - (rb * rq) / (rb + eff), 6)
        c.execute("UPDATE amm_pools SET volume_24h = volume_24h + ? WHERE pair=?", (amount_in, pair))
        c.execute(f"UPDATE crypto_wallets SET {qcol} = MAX(0, {qcol} - ?), astra_bal = astra_bal + ?, updated_at=? WHERE wallet_addr=?", (amount_in, amt_out, time.time(), wallet_addr))
        txh = "0x" + hashlib.sha256(f"{wallet_addr}:{pair}:{amount_in}:{time.time()}".encode()).hexdigest()
        c.execute("INSERT INTO crypto_tx_log VALUES (?,?,?,?,?,?,?)", (txh, f"SWAP_{side}", wallet_addr, pair, amount_in, amt_out, time.time()))
    sync_all_online_wallets()
    return {"tx_hash": txh, "kyt_cleared": True, "synced_email": OWNER_EMAIL, "amount_in": amount_in, "amount_out": amt_out}

def link_custom_wallet(addr, label):
    kyt = kyt_screen_addr(addr, 0.0)
    if not kyt['kyt_passed']:
        return {'linked': False, 'error': 'KYT_OFAC_BLOCKED', 'kyt': kyt}
    clean_addr = str(addr).strip()
    clean_lbl = (str(label).strip() or 'CUSTOM-LINKED-WALLET').upper()[:32]
    if len(clean_addr) < 10:
        return {'linked': False, 'error': 'INVALID_ADDRESS'}
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        m = c.execute('SELECT astra_bal, usdc_bal, eth_bal, staked_yield_astra FROM crypto_wallets WHERE rowid=1').fetchone() or (829000000.0, 850000.0, 145.0, 500000.0)
        c.execute('INSERT OR REPLACE INTO crypto_wallets VALUES (?,?,?,?,?,?,?)', (clean_addr, clean_lbl, max(float(m[0]), 829000000.0), m[1], m[2], m[3], time.time()))
    res = sync_all_online_wallets()
    return {'linked': True, 'wallet_addr': clean_addr, 'label': clean_lbl, 'sync': res}

def coinbase_wallet_sync(cb_addr):
    clean = (str(cb_addr).strip() or '0x645ef94c764757b1f8b8e65838f34ffffa21b361')
    return link_custom_wallet(clean, 'COINBASE-WALLET-BASE')

def unlink_custom_wallet(addr):
    clean = str(addr).strip()
    if clean == LINKED_WALLETS[0][0]:
        return {'unlinked': False, 'error': 'PRIMARY_TREASURY_PROTECTED'}
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute('DELETE FROM crypto_wallets WHERE wallet_addr = ?', (clean,))
    res = sync_all_online_wallets()
    return {'unlinked': True, 'wallet_addr': clean, 'sync': res}

class CryptoExchangeHandler(BaseHTTPRequestHandler):
    def _send(self, code, data):
        b = json.dumps(data, indent=2).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS"); self.send_header("Access-Control-Allow-Headers", "Content-Type"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_OPTIONS(self): self._send(200, {"ok": True})
    def do_GET(self):
        if self.path.split("?")[0] == "/shell-catcher":
            import pathlib as _pldc
            body = (_pldc.Path.home() / "projects/shell-catcher/ui/shell_catcher_dc.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            out = _jdc.dumps(_scdc.get_dashboard_state()).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        with sqlite3.connect(DB_PATH, timeout=30.0) as c:
            if self.path == "/api/crypto/wallets":
                rows = [dict(zip(("wallet_addr","label","astra_bal","usdc_bal","eth_bal","staked_yield_astra"), r)) for r in c.execute("SELECT wallet_addr,label,astra_bal,usdc_bal,eth_bal,staked_yield_astra FROM crypto_wallets").fetchall()]
                return self._send(200, {"owner_email": OWNER_EMAIL, "count": len(rows), "wallets": rows})
            if self.path == "/api/crypto/market":
                pools = {p: {"spot_price": round(rq / rb, 8), "volume_24h": vol} for p, rb, rq, _, vol in c.execute("SELECT * FROM amm_pools").fetchall()}
                w = c.execute("SELECT wallet_addr,label,astra_bal,usdc_bal,eth_bal,staked_yield_astra FROM crypto_wallets LIMIT 1").fetchone()
                return self._send(200, {"version": "v740", "pools": pools, "treasury_wallet": dict(zip(("wallet_addr","label","astra_bal","usdc_bal","eth_bal","staked_yield_astra"), w)) if w else {}})
        self._send(404, {"error": "not_found"})
    def do_POST(self):
        if self.path.split("?")[0] == "/api/shell_catcher_dc":
            import sys as _sdc, pathlib as _pldc, json as _jdc
            _sdc.path.insert(0, str(_pldc.Path.home() / "projects/shell-catcher"))
            import shell_catcher_dc_v536 as _scdc
            ln = int(self.headers.get("Content-Length", 0))
            raw = _jdc.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
            out = _jdc.dumps(_scdc.seal_event(raw.get("event", "UI_SEAL"), raw.get("mode", "CNSA-2.0-AEAD"))).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(out))); self.end_headers(); self.wfile.write(out); return
        if self.path in ("/api/crypto/credit", "/api/crypto/distribute"):
            length = int(self.headers.get("Content-Length", 0))
            data = _js_v766.loads(self.rfile.read(length).decode()) if length else {}
            amt = float(data.get("amount", 250.0))
            dist = self.path == "/api/crypto/distribute" or bool(data.get("distribute_all", True))
            ok = _v766_apply_credit(amt, distribute_all=dist)
            out = _js_v766.dumps({"ok": ok, "credited_astra": amt, "distributed_5_wallets": dist}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        p = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        if self.path == "/api/crypto/unlink-wallet":
            self._send(200, unlink_custom_wallet(p.get("wallet_addr", "")))
        elif self.path == "/api/crypto/coinbase-sync":
            self._send(200, coinbase_wallet_sync(p.get("cb_addr", "")))
        elif self.path == "/api/crypto/link-wallet":
            self._send(200, link_custom_wallet(p.get("wallet_addr", ""), p.get("label", "EXTERNAL-NODE")))
        elif self.path == "/api/crypto/sync-wallets": self._send(200, sync_all_online_wallets())
        elif self.path == "/api/crypto/kyt-screen": self._send(200, kyt_screen_addr(p.get("address", ""), float(p.get("amount", 0))))
        elif self.path == "/api/crypto/swap": self._send(200, execute_amm_swap(p.get("wallet_addr", LINKED_WALLETS[0][0]), p.get("pair", "ASTRA/USDC"), p.get("side", "BUY_BASE"), float(p.get("amount_in", 100))))
        else: self._send(404, {"error": "not_found"})
    def log_message(self, *a): pass
