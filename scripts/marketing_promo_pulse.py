import os, sys, json, time, sqlite3, hashlib
from datetime import datetime, timezone, date

SCRIPTS = os.path.expanduser("~/projects/GIT-BASH/scripts")
if SCRIPTS not in sys.path: sys.path.append(SCRIPTS)

BASE = os.path.expanduser("~/projects/GIT-BASH")
DB = os.path.join(BASE, "astra_datalab.db")
OUT = os.path.join(BASE, "marketing", "live_global_promo_feed.json")

REGIONS = list(("US", "UK", "CA", "DE", "JP", "KR", "SG", "UAE"))
ANGLES = list((
    "COMMAND EVERYTHING. OBEY NOTHING. — Mind Over Machine (Jan 1 - Mar 20, 2027)",
    "Zero-Delay Neural & Humanoid AI Control — Salathanie Enterprises Global Edition",
    "Direct Seed & Enterprise Pilot Window Open — Live Sovereign Compute + BCI Spine",
    "Thought-to-Code Execution on Unitree Ultimate F — Verified SHA-256 Telemetry"
))

def run_promo_upgrade_cycle():
    now = datetime.now(timezone.utc)
    ts = now.strftime("%Y-%m-%d %H:%M:%S")
    days_left = max(0, (date(2027, 3, 20) - now.date()).days)
    idx = now.hour % len(ANGLES)

    sweeps = 0
    if os.path.exists(DB):
        c = sqlite3.connect(DB, timeout=30.0)
        c.execute("PRAGMA busy_timeout=30000;")
        try:
            if c.execute("SELECT 1 FROM sqlite_master WHERE name='overnight_sweeps'").fetchone():
                sweeps = c.execute("SELECT COUNT(*) FROM overnight_sweeps").fetchone()[0]
        finally:
            c.close()

    promo = {
        "ts": ts,
        "engine": "SIMULTANEOUS BUILD + GLOBAL MARKETING ENGINE (v1048)",
        "campaign": "SALATHANIE_MIND_OVER_MACHINE_GLOBAL_Q1_2027",
        "countdown_days": days_left,
        "live_proof_sweeps": sweeps,
        "active_headline": ANGLES[idx],
        "target_regions": REGIONS,
        "creative_assets": list(("image_vGugl0.png (4:5)", "image_EkfVcl.png (1.91:1)")),
        "csv_feed": "~/projects/GIT-BASH/marketing/mind_over_machine_google_ads_global.csv"
    }
    raw = json.dumps(promo, sort_keys=True)
    promo["sha256"] = hashlib.sha256(raw.encode()).hexdigest()
    with open(OUT, "w") as f:
        json.dump(promo, f, indent=2)

    try:
        from virtual_audit_rollback import record_audit_event
        hr_key = "promo_build_" + now.strftime("%Y%m%d_%H")
        record_audit_event("BUILD_PLUS_PROMO_SYNC", {"headline": ANGLES[idx], "sweeps": sweeps}, event_key=hr_key)
    except Exception:
        pass
    return promo

if __name__ == "__main__":
    p = run_promo_upgrade_cycle()
    print("BUILD+PROMO OK | SHA:", p["sha256"][:16], "| Sweeps:", p["live_proof_sweeps"], "| Angle:", p["active_headline"][:42])
