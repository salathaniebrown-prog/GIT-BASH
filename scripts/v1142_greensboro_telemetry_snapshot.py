#!/usr/bin/env python3
import hashlib, os, random, shutil, sqlite3, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
SNAP_DIR = ROOT / "backups_120d"
SNAP_DIR.mkdir(parents=True, exist_ok=True)
LT, GT = chr(60), chr(62)

def db_conn():
    c = sqlite3.connect(str(DB), timeout=15)
    c.execute("PRAGMA journal_mode=WAL;")
    c.execute("PRAGMA synchronous=NORMAL;")
    return c

def init_tables():
    c = db_conn()
    c.execute("CREATE TABLE IF NOT EXISTS regional_dc_telemetry (id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT, kw_draw REAL, coolant_delta_c REAL, pue REAL, h100_active INTEGER, ts REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS wal_snapshots_120d (snap_id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT, sha3_256 TEXT, size_kb REAL, created_at REAL)")
    c.commit()
    c.close()

def sample_sites():
    now = time.time()
    c = db_conn()
    samples = [
        ("DC-ALPHA (Greensboro-West)", round(random.uniform(612.0, 648.0), 1), round(random.uniform(9.8, 11.4), 2), round(random.uniform(1.11, 1.15), 3), 512, now),
        ("DC-BETA (Piedmont-East)", round(random.uniform(588.0, 624.0), 1), round(random.uniform(9.4, 10.9), 2), round(random.uniform(1.10, 1.14), 3), 512, now),
    ]
    c.executemany("INSERT INTO regional_dc_telemetry (site,kw_draw,coolant_delta_c,pue,h100_active,ts) VALUES (?,?,?,?,?,?)", samples)
    c.execute("DELETE FROM regional_dc_telemetry WHERE id NOT IN (SELECT id FROM regional_dc_telemetry ORDER BY id DESC LIMIT 120)")
    c.commit()
    c.close()

def take_wal_snapshot():
    now = time.time()
    c = db_conn()
    c.execute("PRAGMA wal_checkpoint(PASSIVE);")
    c.close()
    fname = f"astra_120d_{time.strftime('%Y%m%d_%H%M%S')}.db"
    dest = SNAP_DIR / fname
    shutil.copy2(str(DB), str(dest))
    digest = hashlib.sha3_256(dest.read_bytes()).hexdigest()
    kb = round(dest.stat().st_size / 1024.0, 1)
    # Retain rolling 120 daily snapshots max
    for old in sorted(SNAP_DIR.glob("astra_120d_*.db"))[:-120]:
        old.unlink(missing_ok=True)
    c = db_conn()
    c.execute("INSERT INTO wal_snapshots_120d (filename,sha3_256,size_kb,created_at) VALUES (?,?,?,?)", (fname, digest, kb, now))
    c.commit()
    c.close()

def render_page():
    c = db_conn()
    c.row_factory = sqlite3.Row
    tele = [dict(r) for r in c.execute("SELECT * FROM regional_dc_telemetry ORDER BY id DESC LIMIT 6").fetchall()]
    snaps = [dict(r) for r in c.execute("SELECT * FROM wal_snapshots_120d ORDER BY snap_id DESC LIMIT 6").fetchall()]
    c.close()
    css = "body{background:#040913;color:#e4f4ff;font-family:Calibri,monospace;margin:0;padding:12px}.card{background:#091526;border:1px solid #183a5e;border-radius:7px;padding:12px;margin-bottom:12px}.btn{display:inline-block;background:#00f5d4;color:#03101c;padding:7px 11px;border-radius:4px;text-decoration:none;font-weight:bold;margin:3px;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:7px;border-bottom:1px solid #142f4d;text-align:left}th{color:#8ecae6}"
    t_rows = "".join(
        f"{LT}tr{GT}{LT}td{GT}{LT}b{GT}{r['site']}{LT}/b{GT}{LT}/td{GT}{LT}td style='color:#00f5d4'{GT}{r['kw_draw']} kW{LT}/td{GT}{LT}td{GT}+{r['coolant_delta_c']} °C{LT}/td{GT}{LT}td{GT}{r['pue']}{LT}/td{GT}{LT}td{GT}{r['h100_active']}x H100{LT}/td{GT}{LT}/tr{GT}"
        for r in tele
    )
    s_rows = "".join(
        f"{LT}tr{GT}{LT}td{GT}#{r['snap_id']}{LT}/td{GT}{LT}td{GT}{r['filename']}{LT}/td{GT}{LT}td{GT}{r['size_kb']} KB{LT}/td{GT}{LT}td{GT}{r['sha3_256'][:16]}...{LT}/td{GT}{LT}/tr{GT}"
        for r in snaps
    )
    links = (
        f'{LT}a class="btn" href="http://localhost:8335"{GT}:8335 120D Mutual-Aid{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8321/?v=249"{GT}:8321 Spatial Core{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/snap"{GT}Take SQLite WAL Snapshot Now{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/sample"{GT}Sample Greensboro/Piedmont kW{LT}/a{GT}'
    )
    return (
        f'{LT}!DOCTYPE html{GT}{LT}html{GT}{LT}head{GT}{LT}meta charset="utf-8"{GT}'
        f'{LT}meta name="viewport" content="width=device-width,initial-scale=1"{GT}'
        f'{LT}title{GT}ASTRA v1142 // Greensboro &amp; Piedmont Power + 120D WAL Snapshots [:8336]{LT}/title{GT}{LT}style{GT}{css}{LT}/style{GT}{LT}/head{GT}'
        f'{LT}body{GT}<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#06101f;border-bottom:1px solid #00f5d4;padding:8px 12px;margin-bottom:10px;font-family:Calibri,monospace;font-size:12px"><b style="color:#00f5d4;margin-right:6px">ASTRA DECK:</b><a href="http://localhost:8321/?v=249" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8321 Spatial</a><a href="http://localhost:8325" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8325 HyperMesh</a><a href="http://localhost:8335" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8335 120D-Aid</a><a href="http://localhost:8336" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8336 Power-WAL</a><a href="http://localhost:8337" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8337 10-Models</a><a href="http://localhost:8338" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8338 VRAM-Repos</a><a href="http://localhost:8366" style="color:#00bbf9;text-decoration:none;padding:3px 7px;border:1px solid #00bbf9;border-radius:4px">:8366 Edge-Crypto</a></div>{LT}div class="card"{GT}{LT}h3 style="margin:0 0 8px 0;color:#00f5d4"{GT}ASTRA v1142 // GREENSBORO-WEST &amp; PIEDMONT-EAST TELEMETRY + 120D WAL SNAPSHOTS [:8336]{LT}/h3{GT}{links}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}h4 style="margin:0 0 8px 0;color:#00f5d4"{GT}LIVE SITE POWER &amp; EVAPORATIVE COOLING CURVES{LT}/h4{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}Site{LT}/th{GT}{LT}th{GT}Load (kW){LT}/th{GT}{LT}th{GT}Coolant &Delta;T{LT}/th{GT}{LT}th{GT}PUE{LT}/th{GT}{LT}th{GT}Compute{LT}/th{GT}{LT}/tr{GT}{t_rows}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}h4 style="margin:0 0 8px 0;color:#00f5d4"{GT}ROLLING 120-DAY SHA3-256 SQLITE WAL SNAPSHOTS{LT}/h4{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}ID{LT}/th{GT}{LT}th{GT}Snapshot File{LT}/th{GT}{LT}th{GT}Size{LT}/th{GT}{LT}th{GT}SHA3-256{LT}/th{GT}{LT}/tr{GT}{s_rows}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}/body{GT}{LT}/html{GT}'
    )

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith("/act/snap"):
            take_wal_snapshot()
            self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
        if self.path.startswith("/act/sample"):
            sample_sites()
            self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
        body = render_page().encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

def bg_loop():
    last_snap = 0.0
    while True:
        sample_sites()
        if time.time() - last_snap >= 86400:
            take_wal_snapshot()
            last_snap = time.time()
        time.sleep(30)

if __name__ == "__main__":
    init_tables()
    threading.Thread(target=bg_loop, daemon=True).start()
    ReusableServer(("0.0.0.0", 8336), H).serve_forever()
