import os, sys, time, subprocess
from datetime import datetime, timezone

SCRIPTS = os.path.expanduser("~/projects/GIT-BASH/scripts")
if SCRIPTS not in sys.path: sys.path.append(SCRIPTS)

TMP = os.environ.get("TMPDIR", "/data/data/com.termux/files/usr/tmp")
STAMP = os.path.join(TMP, "wf6_last_pulse.ts")
PULSE = os.path.join(SCRIPTS, "wf6_seed_sprint_pulse.py")

def maybe_mint_wf6(force=False):
    now = time.time()
    last = float(open(STAMP).read().strip() or 0) if os.path.exists(STAMP) else 0.0
    if force or (now - last) >= 3600:
        if subprocess.run(["python3", PULSE]).returncode == 0:
            open(STAMP, "w").write(str(now))
            try:
                from virtual_audit_rollback import record_audit_event
                from astra_vector_keepalive import ping_vectors
                hr_key = "wf6_" + datetime.now(timezone.utc).strftime("%Y%m%d_%H")
                record_audit_event("WF6_HOURLY_PULSE", {"sprint": "2027-01-01..2027-03-20"}, event_key=hr_key)
                ping_vectors()
                subprocess.run(["python3", os.path.join(SCRIPTS, "dc_perf_recovery.py")])
                subprocess.run(["python3", os.path.join(SCRIPTS, "dc_snapshot_recover.py")])
            except Exception:
                pass

if __name__ == "__main__":
    maybe_mint_wf6(force=True)
