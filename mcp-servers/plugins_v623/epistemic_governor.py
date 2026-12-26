import os, time, json, sqlite3, hashlib
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB_PATH = ROOT / "astra_kernel_wal.db"
STATE_FILE = ROOT / "backups" / "v624_wisdom_state.json"

def _read_ram_mb():
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemAvailable:"):
                return round(int(line.split()[1]) / 1024.0, 1)
    except Exception:
        pass
    return 512.0

def _read_temp_c():
    for z in sorted(Path("/sys/class/thermal").glob("thermal_zone*/temp")):
        try:
            v = int(z.read_text().strip())
            v = v / 1000.0 if v > 1000 else float(v)
            if 20.0 <= v <= 95.0:
                return round(v, 1)
        except Exception:
            continue
    return 35.0

def _disk_pct():
    st = os.statvfs(str(ROOT))
    tot = st.f_blocks * st.f_frsize
    avail = st.f_bavail * st.f_frsize
    return round(((tot - avail) / tot) * 100.0, 1) if tot > 0 else 0.0

def evaluate_wisdom(action_name="IDLE_OBSERVE", record=False):
    ram = _read_ram_mb()
    temp = _read_temp_c()
    disk = _disk_pct()

    ram_score = min(1.0, max(0.0, (ram - 280.0) / 300.0))
    therm_score = min(1.0, max(0.0, (48.0 - temp) / 16.0))
    disk_score = min(1.0, max(0.0, (95.0 - disk) / 25.0))

    conf_bound = round(0.5 * ram_score + 0.3 * therm_score + 0.2 * disk_score, 3)

    if conf_bound >= 0.72:
        verdict = "PROCEED_VERIFIED"
        restraint = "FULL_THROUGHPUT_SAFE"
    elif conf_bound >= 0.45:
        verdict = "THROTTLE_RESTRAINT"
        restraint = "SHED_TYPE2_AND_LIMIT_BATCH"
    else:
        verdict = "HOLD_PRESERVE_CORE"
        restraint = "BLOCK_HEAVY_EXEC_PROTECT_WAL"

    out = {
        "conf_bound": conf_bound,
        "verdict": verdict,
        "restraint": restraint,
        "horizon_risk": round(1.0 - conf_bound, 3),
        "ram_mb": ram,
        "temp_c": temp,
        "disk_pct": disk,
        "last_eval": action_name
    }

    if record:
        sha = hashlib.sha256(f"{time.time()}:{action_name}:{conf_bound}".encode()).hexdigest()[:14]
        out["sha"] = sha
        conn = sqlite3.connect(str(DB_PATH))
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE IF NOT EXISTS wisdom_governor_log (id INTEGER PRIMARY KEY, ts INTEGER, action TEXT, conf REAL, verdict TEXT, sha TEXT);")
        conn.execute("INSERT INTO wisdom_governor_log (ts, action, conf, verdict, sha) VALUES (?, ?, ?, ?, ?);", (int(time.time()), action_name, conf_bound, verdict, sha))
        conn.commit()
        conn.close()
        STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
        STATE_FILE.write_text(json.dumps(out))

    return out

def get_state():
    return {"wisdom_governor": evaluate_wisdom("LIVE_TELEMETRY", record=False)}

def handle_post(path, raw):
    if path != "/api/v624/wisdom_gate":
        return None
    action = "BATCH_PREFLIGHT_CHECK"
    if raw:
        try:
            action = str(json.loads(raw).get("action", action))[:60]
        except Exception:
            pass
    return {"ok": True, "wisdom_governor": evaluate_wisdom(action, record=True)}
