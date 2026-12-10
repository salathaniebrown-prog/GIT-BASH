import json, sqlite3, subprocess, pathlib, time, socket
from urllib.parse import urlparse, parse_qs
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DIR = pathlib.Path.home() / "projects/GIT-BASH"
DB_PATH = DIR / "json_vault/forever_memory.db"
VAULT_PY = DIR / "mcp-servers/forever_vault.py"
PORTS = Array = (8310, 8321, 8323, 8088, 8501)

def port_open(p):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.25)
        return s.connect_ex(("127.0.0.1", p)) == 0

def get_status():
    temp_c = 32.0
    try:
        temp_c = float(json.loads(subprocess.check_output(["termux-battery-status"], timeout=1.5)).get("temperature", 32.0))
    except Exception: pass
    free_mb = 0
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                if line.startswith("MemAvailable:"):
                    free_mb = int(line.split()[1]) // 1024
                    break
    except Exception:
        pass

    vault_count, last_hash, hist = 0, "NONE", list()
    if DB_PATH.exists():
        try:
            conn = sqlite3.connect(str(DB_PATH), timeout=2)
            row = conn.execute("SELECT sha256 FROM memory_chain ORDER BY seq DESC LIMIT 1").fetchone()
            total = conn.execute("SELECT COUNT(*) FROM memory_chain").fetchone()[0]
            hist = conn.execute("SELECT seq, tag, payload, sha256 FROM memory_chain ORDER BY seq DESC LIMIT 5").fetchall()
            vault_count = total or 0
            last_hash = (row[0] if row and row[0] else "NONE")[:10]
            conn.close()
        except Exception:
            pass

    def alive(pat):
        return subprocess.run(["pgrep", "-f", pat], stdout=subprocess.DEVNULL).returncode == 0

    active_cnt = sum(1 for port in PORTS if port_open(port))
    cone_data = {
        "apex_z": round(1.2 + (active_cnt * 0.45), 2),
        "base_r": round(max(0.4, (free_mb / 512.0)), 2),
        "flux_hz": round(60.0 + (active_cnt * 12.5) - max(0, temp_c - 32.0) * 1.5, 1),
        "phase_deg": int((time.time() * 45) % 360),
        "lock": active_cnt >= 3
    }
    return {
        "conical": cone_data,
        "ram_mb": free_mb, "temp_c": temp_c,
        "ports": {str(p): port_open(p) for p in PORTS},
        "vault_count": vault_count,
        "vault_hash": last_hash,
        "history": [{"seq": r[0], "tag": r[1], "msg": r[2][:40], "hash": r[3][:8]} for r in hist],
        "master": alive("[a]stra_lean_master.py"),
        "forever": alive("[a]stra_forever.sh"),
        "guard": alive("[e]lite_guard_tonight.sh"),
        "crond": alive("^crond$")
    }

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/git-snap":
            subprocess.run(["git", "-C", str(DIR), "add", "-A"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            subprocess.run(["git", "-C", str(DIR), "commit", "-m", f"HUD Git Snap {time.strftime('%Y-%m-%d %H:%M:%S')}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif parsed.path == "/seal" and VAULT_PY.exists():
            qs = parse_qs(parsed.query)
            note = qs.get("note", [""])[0].strip()
            ts = time.strftime("%Y-%m-%d %H:%M:%S")
            msg = f"{note} ({ts})" if note else f"Manual HUD seal at {ts}"
            tag = "HUD_NOTE" if note else "HUD_MANUAL"
            subprocess.run(["python3", str(VAULT_PY), "save", tag, msg], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        body = json.dumps(get_status()).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    ThreadingHTTPServer.allow_reuse_address = True
    ThreadingHTTPServer(("0.0.0.0", 8323), Handler).serve_forever()
