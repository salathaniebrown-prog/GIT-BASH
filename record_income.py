#!/data/data/com.termux/files/usr/bin/python3
import sqlite3, sys, time

DB = "/data/data/com.termux/files/home/projects/GIT-BASH/astra_datalab.db"
WALLET = "0x38435Eb469549166185b266c25c0391C650f0006"

amount = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
source = sys.argv[2] if len(sys.argv) > 2 else "BUSINESS_COMPUTE_PAYOUT"
expense = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0

if amount <= 0:
    print("Usage: python3 record_income.py <gross_usd> [source_label] [expense_usd]")
    sys.exit(1)

net = round(amount - expense, 4)
c = sqlite3.connect(DB, timeout=10)
c.execute("PRAGMA journal_mode=WAL;")
c.execute(
    "INSERT INTO revenue_ledger (ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet) VALUES (?, ?, ?, ?, ?, ?, ?)",
    (round(time.time(), 2), source.upper(), 1.0, amount, expense, net, WALLET)
)
c.commit()
c.close()
print(f"RECORDED: +${amount:.2f} GROSS | -${expense:.2f} EXPENSE | +${net:.2f} NET ({source.upper()})")
