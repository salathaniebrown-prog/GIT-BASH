import time, socket, sqlite3, subprocess, pathlib

DIR = pathlib.Path.home() / "projects/GIT-BASH"
DB = DIR / "json_vault/forever_memory.db"
SERVICES = {
    8310: ["python3", str(DIR / "mcp-servers/mcp_8310_bridge.py")],
    8321: ["python3", "-u", str(DIR / "mcp-servers/mesh_3d.py")],
    8323: ["python3", str(DIR / "mcp-servers/guard_hud_api.py")]
}

def is_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", port)) == 0

while True:
    for port, cmd in SERVICES.items():
        if not is_open(port):
            subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    if DB.exists():
        try:
            c = sqlite3.connect(str(DB), timeout=5)
            c.execute("PRAGMA busy_timeout=5000;")
            c.execute("PRAGMA wal_checkpoint(PASSIVE);")
            c.close()
        except Exception:
            pass
    time.sleep(15)
