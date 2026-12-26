import sqlite3, hashlib, json, os
from datetime import datetime, timezone, date

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
START = date(2027, 1, 1)
DUE = date(2027, 3, 20)
TODAY = datetime.now(timezone.utc).date()

total_days = (DUE - START).days
days_left = max(0, (DUE - TODAY).days)
elapsed = max(0, min(total_days, (TODAY - START).days))
pct = round((elapsed / total_days) * 100, 1)
ts_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

payload = {
    "project": "MIND OVER MACHINE",
    "window": "2027-01-01 -> 2027-03-20",
    "days_remaining": days_left,
    "sprint_pct": pct,
    "ports_locked": "11/11",
    "mesh_nodes": "30/30",
    "ts": ts_str
}

raw = json.dumps(payload, sort_keys=True)
sha = hashlib.sha256(raw.encode()).hexdigest()

conn = sqlite3.connect(DB, timeout=30.0)
conn.execute("PRAGMA journal_mode=WAL;")
conn.execute("PRAGMA busy_timeout=30000;")

cols = [r[1] for r in conn.execute("PRAGMA table_info(wf_execution_receipts)").fetchall()]
non_pk = [c for c in cols if c.lower() != "id"]

vals = []
for c in non_pk:
    cl = c.lower()
    if "ts" in cl or "time" in cl or "created" in cl:
        vals.append(ts_str)
    elif "work" in cl or "name" in cl or "wf" in cl:
        vals.append("06_brain_over_machine_comfy_247.yml")
    elif "sha" in cl or "hash" in cl or "receipt" in cl:
        vals.append(sha)
    else:
        vals.append(raw)

placeholders = ", ".join(["?"] * len(non_pk))
col_list = ", ".join(non_pk)
conn.execute(f"INSERT INTO wf_execution_receipts ({col_list}) VALUES ({placeholders})", vals)
conn.commit()
conn.close()

print(f"SCHEMA COLS: {cols}")
print(f"WF6 RECEIPT: {sha[:16]} | Due: {DUE} ({days_left}d left) | {raw}")
