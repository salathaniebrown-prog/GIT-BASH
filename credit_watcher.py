#!/data/data/com.termux/files/usr/bin/python3
import json, sqlite3, time
from asic_chain_reader import read_treasury

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
prev = read_treasury()
print(f"WATCHING ON-CHAIN CREDITS -> USDC: {prev['base_usdc']} | Base-ETH: {prev['base_eth']} | L1-ETH: {prev['eth_l1']} | SOL: {prev['sol_sol']}")

while True:
    time.sleep(15)
    curr = read_treasury()
    for key, label in [("base_usdc", "BASE_USDC"), ("base_eth", "BASE_ETH"), ("eth_l1", "ETH_L1"), ("sol_sol", "SOLANA")]:
        diff = round(curr.get(key, 0.0) - prev.get(key, 0.0), 6)
        if diff > 0:
            c = sqlite3.connect(DB, timeout=10)
            c.execute("PRAGMA journal_mode=WAL;")
            c.execute(
                "INSERT INTO revenue_ledger (ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (round(time.time(), 2), f"ONCHAIN_CREDIT_{label}", diff, diff if key == "base_usdc" else 0.0, 0.0, diff if key == "base_usdc" else 0.0, "0x38435Eb469549166185b266c25c0391C650f0006")
            )
            c.commit()
            c.close()
            print(f"[CREDIT DETECTED] +{diff} {label}")
    prev = curr
