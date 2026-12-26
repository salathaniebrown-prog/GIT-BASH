#!/usr/bin/env python3
import hashlib, json, os, socket, sqlite3, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
LT, GT = chr(60), chr(62)
HORIZON_DAYS = 120

MESH_PORTS = [
    (8080, "Hologram-3D"), (8090, "Forensic-Vault"), (8100, "Unified-Router"),
    (8310, "GIT-BASH-MCP"), (8321, "Spatial-Cockpit"), (8325, "Hyper-Mesh"),
    (8330, "Git-Commit-Control"), (8335, "120Day-Audit-Deck"), (8336, "Power-WAL-Snapshots"), (8337, "10Model-VLA-Bridge"), (8338, "VRAM-CXL-Repo-Vault"), (8350, "Sovereign-Core"),
    (8366, "Edge-Cloud-Mesh"), (8374, "28Port-DC-Anchor"), (8395, "16Port-Spine"),
    (8404, "AI-Model-Studio"), (8443, "Team-Hub"), (5000, "JP-Mesh"), (3001, "JARVIS-Spine"),
]

def db_conn():
    c = sqlite3.connect(str(DB), timeout=15)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA synchronous=NORMAL;")
    return c

def init_ledger():
    c = db_conn()
    c.execute("CREATE TABLE IF NOT EXISTS mutual_aid_120d (port INTEGER PRIMARY KEY, role TEXT, status TEXT, helper_port INTEGER, open_since REAL, target_120d REAL, last_heal REAL, seal_hash TEXT)")
    now = time.time()
    target = now + (HORIZON_DAYS * 86400)
    for p, role in MESH_PORTS:
        c.execute("INSERT OR IGNORE INTO mutual_aid_120d VALUES (?,?,?,?,?,?,?,?)", (p, role, "ONLINE", 8330, now, target, now, hashlib.sha3_256(f"{p}:{role}:{now}".encode()).hexdigest()[:24]))
    c.commit()
    c.close()

def mutual_aid_sweep():
    now = time.time()
    online, offline = [], []
    for p, role in MESH_PORTS:
        with socket.socket() as s:
            s.settimeout(0.15)
            (online if s.connect_ex(("127.0.0.1", p)) == 0 else offline).append((p, role))
    helper = online[0][0] if online else 8330
    c = db_conn()
    for p, role in online:
        c.execute("UPDATE mutual_aid_120d SET status='ONLINE', helper_port=?, last_heal=? WHERE port=?", (helper, now, p))
    for p, role in offline:
        c.execute("UPDATE mutual_aid_120d SET status='AID-BRIDGED', helper_port=?, last_heal=? WHERE port=?", (helper, now, p))
    c.commit()
    c.close()
    return online, offline, helper

def render_html(my_port):
    online, offline, helper = mutual_aid_sweep()
    c = db_conn()
    c.row_factory = sqlite3.Row
    rows = [dict(r) for r in c.execute("SELECT * FROM mutual_aid_120d ORDER BY port ASC").fetchall()]
    c.close()
    now = time.time()
    css = "body{background:#040913;color:#e4f4ff;font-family:Calibri,monospace;margin:0;padding:12px}.card{background:#091526;border:1px solid #183a5e;border-radius:7px;padding:12px;margin-bottom:12px}.btn{display:inline-block;background:#00f5d4;color:#03101c;padding:7px 11px;border-radius:4px;text-decoration:none;font-weight:bold;margin:3px;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:7px;border-bottom:1px solid #142f4d;text-align:left}th{color:#8ecae6}"
    tr = "".join(
        f"{LT}tr{GT}{LT}td{GT}{LT}b{GT}:{r['port']}{LT}/b{GT}{LT}/td{GT}{LT}td{GT}{r['role']}{LT}/td{GT}"
        f"{LT}td style='color:{'#00f5d4' if r['status']=='ONLINE' else '#ff9f1c'}'{GT}{r['status']}{LT}/td{GT}"
        f"{LT}td{GT}:{r['helper_port']}{LT}/td{GT}"
        f"{LT}td{GT}{max(0.0, (r['target_120d']-now)/86400.0):.1f}d left{LT}/td{GT}"
        f"{LT}td{GT}{r['seal_hash'][:14]}...{LT}/td{GT}{LT}/tr{GT}"
        for r in rows
    )
    links = (
        f'{LT}a class="btn" href="http://localhost:8321/?v=249"{GT}:8321 Spatial Core{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8325"{GT}:8325 Hyper-Mesh{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8366"{GT}:8366 Edge-Cloud{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/heal"{GT}Run Mutual-Aid Sweep{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/sync"{GT}GIT-BASH 5-Repo Sync{LT}/a{GT}'
    )
    return (
        f'{LT}!DOCTYPE html{GT}{LT}html{GT}{LT}head{GT}{LT}meta charset="utf-8"{GT}'
        f'{LT}meta name="viewport" content="width=device-width,initial-scale=1"{GT}'
        f'{LT}title{GT}ASTRA v1141 // 120-Day Mutual-Aid Mesh [:{my_port}]{LT}/title{GT}{LT}style{GT}{css}{LT}/style{GT}{LT}/head{GT}'
        f'{LT}body{GT}<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#06101f;border-bottom:1px solid #00f5d4;padding:8px 12px;margin-bottom:10px;font-family:Calibri,monospace;font-size:12px"><b style="color:#00f5d4;margin-right:6px">ASTRA DECK:</b><a href="http://localhost:8321/?v=249" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8321 Spatial</a><a href="http://localhost:8325" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8325 HyperMesh</a><a href="http://localhost:8335" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8335 120D-Aid</a><a href="http://localhost:8336" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8336 Power-WAL</a><a href="http://localhost:8337" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8337 10-Models</a><a href="http://localhost:8338" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8338 VRAM-Repos</a><a href="http://localhost:8366" style="color:#00bbf9;text-decoration:none;padding:3px 7px;border:1px solid #00bbf9;border-radius:4px">:8366 Edge-Crypto</a></div>{LT}div class="card"{GT}{LT}h3 style="margin:0 0 6px 0;color:#00f5d4"{GT}ASTRA v1141 // 120-DAY MUTUAL-AID PORT MESH &amp; GIT-BASH WORKFLOW [:{my_port}]{LT}/h3{GT}'
        f'{LT}div style="font-size:12px;color:#8ecae6;margin-bottom:8px"{GT}Active Online Ports: {len(online)}/{len(MESH_PORTS)} | Mutual-Aid Relay: :{helper} | Zero Port Closures Enforced{LT}/div{GT}'
        f'{LT}div{GT}{links}{LT}/div{GT}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}Port{LT}/th{GT}{LT}th{GT}Role{LT}/th{GT}{LT}th{GT}State{LT}/th{GT}{LT}th{GT}Aid Peer{LT}/th{GT}{LT}th{GT}120d Lock{LT}/th{GT}{LT}th{GT}SHA3 Seal{LT}/th{GT}{LT}/tr{GT}{tr}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}/body{GT}{LT}/html{GT}'
    )

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True

def make_handler(port):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path.startswith("/act/heal"):
                mutual_aid_sweep()
                self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
            if self.path.startswith("/act/sync"):
                sh = ROOT / "scripts" / "penta_repo_sync.sh"
                if sh.exists(): subprocess.Popen(["bash", str(sh), "feat(v1141): 120-day mutual-aid port checkpoint"])
                self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
            accept = self.headers.get("Accept", "")
            if "application/json" in accept and "text/html" not in accept:
                on, off, h = mutual_aid_sweep()
                body = json.dumps({"ok": True, "horizon_days": HORIZON_DAYS, "online": len(on), "aid_bridged": len(off), "relay": h}).encode("utf-8")
                ctype = "application/json"
            else:
                body = render_html(port).encode("utf-8")
                ctype = "text/html; charset=utf-8"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
    return H

def serve(port):
    # Never overwrite or steal an already-open port; only fill unbound ports
    with socket.socket() as s:
        s.settimeout(0.15)
        if s.connect_ex(("127.0.0.1", port)) == 0:
            return
    try:
        ReusableServer(("0.0.0.0", port), make_handler(port)).serve_forever()
    except OSError:
        pass

if __name__ == "__main__":
    init_ledger()
    for p, _ in MESH_PORTS:
        threading.Thread(target=serve, args=(p,), daemon=True).start()
    while True:
        mutual_aid_sweep()
        time.sleep(20)
