#!/usr/bin/env python3
import datetime, hashlib, json, pathlib, sqlite3, subprocess

HOME = pathlib.Path.home()
DB = HOME / "projects/GIT-BASH/astra_datalab.db"
BASE_FILE = HOME / "projects/shell-catcher/.cron_sha256"

def check_tamper():
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    con = sqlite3.connect(str(DB), timeout=10.0)
    con.execute("PRAGMA journal_mode=WAL;")
    con.execute("CREATE TABLE IF NOT EXISTS tamper_events (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, category TEXT, detail TEXT);")

    # 1. Check active wake-lock
    ps_out = subprocess.check_output(["ps", "-ef"], text=True, stderr=subprocess.DEVNULL)
    wake_held = "termux-wake-lock" in ps_out or "wake_lock" in ps_out
    if not wake_held:
        subprocess.Popen(["termux-wake-lock"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        con.execute("INSERT INTO tamper_events (ts, category, detail) VALUES (?, ?, ?)", (ts, "WAKELOCK_RESTORED", "Re-acquired dropped Termux wake-lock"))

    # 2. Check crontab SHA-256 baseline
    cron_raw = subprocess.run(["crontab", "-l"], capture_output=True, text=True).stdout.encode("utf-8")
    cron_hash = hashlib.sha256(cron_raw).hexdigest()[:24]
    if not BASE_FILE.exists():
        BASE_FILE.write_text(cron_hash, encoding="utf-8")
        cron_status = "BASELINED"
    else:
        saved = BASE_FILE.read_text(encoding="utf-8").strip()
        if saved != cron_hash:
            cron_status = "DRIFT_DETECTED"
            con.execute("INSERT INTO tamper_events (ts, category, detail) VALUES (?, ?, ?)", (ts, "CRON_DRIFT", f"Hash changed {saved} -> {cron_hash}"))
        else:
            cron_status = "VERIFIED"

    con.execute("DELETE FROM tamper_events WHERE id NOT IN (SELECT id FROM tamper_events ORDER BY id DESC LIMIT 100);")
    con.commit()
    con.close()
    return {"ts": ts, "wake_lock": "HELD" if wake_held else "RE-ACQUIRED", "crontab": cron_status, "cron_sha256": cron_hash}

if __name__ == "__main__":
    print(json.dumps(check_tamper(), indent=2))
