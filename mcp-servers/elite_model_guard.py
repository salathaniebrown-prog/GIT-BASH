import os, time, sqlite3, subprocess, urllib.request, pathlib

DIR = pathlib.Path.home() / "projects/GIT-BASH"
VAULT = DIR / "json_vault"
VAULT.mkdir(parents=True, exist_ok=True)
DB_PATH = VAULT / "forever_memory.db"
LOG_PATH = VAULT / "elite_guard_tonight.log"

def get_free_ram_mb():
    try:
        with open("/proc/meminfo", "r") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    return int(line.split()[1]) // 1024
    except Exception:
        return 0
    return 0

def check_port(url):
    try:
        with urllib.request.urlopen(url, timeout=3) as r:
            return r.status == 200
    except Exception:
        return False

def checkpoint_wal():
    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=5)
            conn.execute("PRAGMA busy_timeout=10000;")
    try: conn.execute("PRAGMA wal_checkpoint(PASSIVE);")
    except Exception: pass
            conn.close()
        except Exception:
            pass

def seal_event(tag, msg):
    vault_py = DIR / "mcp-servers/forever_vault.py"
    if vault_py.exists():
        subprocess.run(["python3", str(vault_py), "save", tag, msg], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def guard_cycle():
    free_mb = get_free_ram_mb()
    ok_8310 = check_port("http://localhost:8310/health")
    ok_8321 = check_port("http://localhost:8321/")
    action = "NOMINAL"

    if free_mb > 0 and free_mb < 850:
        subprocess.run(["pkill", "-f", "main_armor_watchdog.py"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        checkpoint_wal()
        action = f"RAM_GUARD_TRIM(free={free_mb}MB)"
        seal_event("ELITE_GUARD", action)

    ok_8323 = check_port("http://localhost:8323/status")
    if not ok_8323:
        subprocess.Popen(["python3", str(DIR / "mcp-servers/guard_hud_api.py")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    if not ok_8310 or not ok_8321:
        subprocess.run(["bash", str(DIR / "mcp-servers/astra_boot.sh")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        action = f"HEAL_PORTS(8310={ok_8310},8321={ok_8321})"
        seal_event("ELITE_HEAL", action)

    checkpoint_wal()
    ts = time.strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] RAM={free_mb}MB | 8310={ok_8310} | 8321={ok_8321} | {action}\n"
    with open(LOG_PATH, "a", encoding="utf-8") as f:
        f.write(line)
    return line.strip()

if __name__ == "__main__":
    print(guard_cycle())
