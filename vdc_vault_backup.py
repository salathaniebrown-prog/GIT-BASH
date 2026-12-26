#!/usr/bin/env python3
import glob, os, sqlite3, subprocess, time

BASE = os.path.expanduser("~/projects/GIT-BASH")
DB = os.path.join(BASE, "vdc_ledger.db")
BDIR = os.path.join(BASE, "backups")
os.makedirs(BDIR, exist_ok=True)

def run_daily_snapshot():
    stamp = time.strftime("%Y%m%d_%H%M%S")
    dst = os.path.join(BDIR, f"vdc_ledger_{stamp}.db")
    with sqlite3.connect(DB, timeout=30.0) as src, sqlite3.connect(dst, timeout=30.0) as out:
        src.backup(out)
    old = sorted(glob.glob(os.path.join(BDIR, "vdc_ledger_*.db")))
    for f in old[:-7]:
        try: os.remove(f)
        except Exception: pass
    subprocess.run(["git", "-C", BASE, "add", "-f", "reports/vdc_crypto_dossier.md", "reports/vdc_crypto_dossier.json", "reports/coinbase_listing_pack.md", "reports/contractor_rfp_64rack.md"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run(["git", "-C", BASE, "commit", "-m", f"auto-snapshot: daily ledger & dossier backup {stamp}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return {"backed_up": True, "snapshot": os.path.basename(dst), "retained_count": min(len(old), 7)}

if __name__ == "__main__":
    print(run_daily_snapshot())
