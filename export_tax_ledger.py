#!/data/data/com.termux/files/usr/bin/python3
import csv, datetime, json, sqlite3, time
from pathlib import Path

BASE = Path("/data/data/com.termux/files/home/projects/GIT-BASH")
DB = BASE / "astra_datalab.db"
EXPORTS = BASE / "exports"
EXPORTS.mkdir(exist_ok=True)

ts_tag = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
csv_file = EXPORTS / f"astra_tax_ledger_{ts_tag}.csv"
json_file = EXPORTS / f"astra_tax_summary_{ts_tag}.json"

c = sqlite3.connect(str(DB), timeout=10)
rows = c.execute(
    "SELECT id, ts, source_type, units_processed, gross_usd, power_cost_usd, net_usd, payout_wallet FROM revenue_ledger ORDER BY id ASC"
).fetchall()
c.close()

gross_total = round(sum(r[4] for r in rows), 4)
power_total = round(sum(r[5] for r in rows), 4)
net_total = round(sum(r[6] for r in rows), 4)

with open(csv_file, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["entry_id", "timestamp_utc", "source_type", "units", "gross_usd", "utility_expense_usd", "net_income_usd", "payout_wallet"])
    for r in rows:
        iso = datetime.datetime.fromtimestamp(r[1], tz=datetime.timezone.utc).isoformat()
        w.writerow([r[0], iso, r[2], r[3], f"{r[4]:.6f}", f"{r[5]:.6f}", f"{r[6]:.6f}", r[7]])

summary = dict(
    generated_at_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
    jurisdiction="US Federal / North Carolina (Greensboro)",
    record_count=len(rows),
    gross_compute_income_usd=gross_total,
    deductible_power_expense_usd=power_total,
    net_taxable_income_usd=net_total,
    csv_path=str(csv_file)
)
json_file.write_text(json.dumps(summary, indent=2))
print(json.dumps(summary, indent=2))
