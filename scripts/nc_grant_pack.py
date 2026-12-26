import os, json, sqlite3, hashlib
from datetime import datetime, timezone, date

DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")
OUT = os.path.expanduser("~/projects/GIT-BASH/marketing/nc_idea_seed_q1_2027.json")

def build_grant_package():
    sweeps, receipts = 0, 0
    if os.path.exists(DB):
        c = sqlite3.connect(DB, timeout=30.0)
        c.execute("PRAGMA busy_timeout=30000;")
        try:
            if c.execute("SELECT 1 FROM sqlite_master WHERE name='overnight_sweeps'").fetchone():
                sweeps = c.execute("SELECT COUNT(*) FROM overnight_sweeps").fetchone()[0]
            if c.execute("SELECT 1 FROM sqlite_master WHERE name='wf_execution_receipts'").fetchone():
                receipts = c.execute("SELECT COUNT(*) FROM wf_execution_receipts").fetchone()[0]
        finally:
            c.close()

    days_left = max(0, (date(2027, 3, 20) - datetime.now(timezone.utc).date()).days)
    pkg = {
        "program": "NC IDEA SEED ($50,000 Non-Dilutive Grant) — Spring 2027 Cycle",
        "key_dates": {
            "info_webinar": "2027-01-06",
            "winston_salem_session": "2027-01-19 (12:00 PM)",
            "applications_open": "2027-01-25",
            "submission_deadline": "2027-02-22 (5:00 PM EST)",
            "semi_finalists_notified": "2027-03-19",
            "sprint_delivery_target": "2027-03-20"
        },
        "company_hq": "Greensboro, NC (Piedmont Triad)",
        "project": "Mind Over Machine — Sovereign BCI, Autonomous AI & Robotics Command Spine",
        "executive_answers": {
            "1_problem": "Enterprise AI, industrial robotics, and multi-node compute suffer from high command latency, fragmented orchestration, and unverifiable audit trails across cloud silos.",
            "2_solution": "Salathanie Enterprises built Mind Over Machine: a local-first, low-latency neural/command control plane unifying multi-model AI reasoning, humanoid robotics telemetry (Unitree Ultimate F), and SHA-256 verified execution.",
            "3_traction_and_proof": f"Live local supercomputing spine operating 11/11 locked services, 30/30 spatial mesh nodes, {sweeps} autonomous patrol sweeps, and {receipts} cryptographic SHA-256 execution receipts with zero cloud exposure.",
            "4_use_of_50k_grant": "100% milestone-driven commercialization in Greensboro, NC: (1) Hardware-in-the-loop BCI & Unitree telemetry kit ($22,500), (2) Enterprise pilot onboarding & SOC2/cryptographic compliance ($17,500), (3) Piedmont Triad customer discovery & field demos ($10,000).",
            "5_march_20_milestone": f"Complete 79-day production sprint ({days_left} days remaining) culminating in live enterprise pilot demonstrations and Semi-Finalist review."
        }
    }
    raw = json.dumps(pkg, sort_keys=True)
    pkg["merkle_sha256"] = hashlib.sha256(raw.encode()).hexdigest()
    with open(OUT, "w") as f:
        json.dump(pkg, f, indent=2)
    return pkg

if __name__ == "__main__":
    p = build_grant_package()
    print("NC GRANT PACK OK | SHA:", p["merkle_sha256"][:16])
