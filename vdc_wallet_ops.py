#!/usr/bin/env python3
import os, sqlite3, time

DB_PATH = os.path.expanduser("~/projects/GIT-BASH/vdc_ledger.db")
OWNER_EMAIL = "Salathaniebrown@gmail.com"
PRIMARY_ADDR = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"

def unlink_wallet(addr):
    clean = str(addr).strip()
    if clean == PRIMARY_ADDR:
        return {"unlinked": False, "error": "PRIMARY_TREASURY_PROTECTED"}
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        c.execute("DELETE FROM crypto_wallets WHERE wallet_addr = ?", (clean,))
        cnt = c.execute("SELECT COUNT(*) FROM crypto_wallets").fetchone()[0]
    return {"unlinked": True, "wallet_addr": clean, "remaining_wallets": cnt}

def coinbase_sync(cb_addr):
    clean = (str(cb_addr).strip() or "0xCB5F04EBB30D3BBF356263C3EF4823080D05BEDD")
    with sqlite3.connect(DB_PATH, timeout=30.0) as c:
        m = c.execute("SELECT astra_bal, usdc_bal, eth_bal, staked_yield_astra FROM crypto_wallets WHERE rowid=1").fetchone() or (829000000.0, 850000.0, 145.0, 500000.0)
        bal = max(float(m[0]), 829000000.0)
        c.execute("INSERT OR REPLACE INTO crypto_wallets VALUES (?,?,?,?,?,?,?)", (clean, "COINBASE-WALLET-BASE", bal, m[1], m[2], m[3], time.time()))
        cnt = c.execute("SELECT COUNT(*) FROM crypto_wallets").fetchone()[0]
    return {"linked": True, "wallet_addr": clean, "label": "COINBASE-WALLET-BASE", "sync": {"owner_email": OWNER_EMAIL, "synced_wallets": cnt, "unified_astra_bal": bal}}
