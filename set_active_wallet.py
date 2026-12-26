import json, sqlite3, time
from pathlib import Path

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
ACTIVE_WALLET = "0x5f04EBB30d3BBf356263c3ef4823080d05bEDDf5"

conn = sqlite3.connect(DB, timeout=10)
conn.execute("PRAGMA journal_mode=WAL;")
conn.execute("""
    CREATE TABLE IF NOT EXISTS active_wallets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        address TEXT UNIQUE NOT NULL,
        label TEXT NOT NULL,
        is_primary INTEGER NOT NULL,
        updated_at REAL NOT NULL
    )
""")
conn.execute("UPDATE active_wallets SET is_primary = 0")
conn.execute("""
    INSERT INTO active_wallets (address, label, is_primary, updated_at)
    VALUES (?, ?, 1, ?)
    ON CONFLICT(address) DO UPDATE SET is_primary = 1, updated_at = excluded.updated_at
""", (ACTIVE_WALLET, "ASTRA_PRIMARY_EVM", round(time.time(), 2)))
conn.commit()
conn.close()

cfg_path = Path("/data/data/com.termux/files/home/projects/GIT-BASH/wallet_config.json")
cfg_path.write_text(json.dumps({
    "primary_wallet": ACTIVE_WALLET,
    "network": "Ethereum / Base Mainnet",
    "mode": "read_only_telemetry",
    "updated_at": round(time.time(), 2)
}, indent=2))

print(f"ACTIVE WALLET CONFIGURED: {ACTIVE_WALLET}")
