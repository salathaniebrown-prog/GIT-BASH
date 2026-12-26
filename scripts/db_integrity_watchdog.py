import os, sys, sqlite3

SCRIPTS = os.path.expanduser("~/projects/GIT-BASH/scripts")
if SCRIPTS not in sys.path: sys.path.append(SCRIPTS)
DB = os.path.expanduser("~/projects/GIT-BASH/astra_datalab.db")

def verify_or_autorecover():
    if not os.path.exists(DB):
        return {"status": "MISSING_DB"}
    try:
        c = sqlite3.connect(DB, timeout=15.0)
        res = c.execute("PRAGMA quick_check;").fetchone()[0]
        c.close()
        if str(res).lower() == "ok":
            return {"status": "HEALTHY"}
    except Exception:
        pass
    from virtual_audit_rollback import rollback_and_autoreplay
    return {"status": "AUTO_RECOVERED", "detail": rollback_and_autoreplay()}

if __name__ == "__main__":
    print(verify_or_autorecover())
