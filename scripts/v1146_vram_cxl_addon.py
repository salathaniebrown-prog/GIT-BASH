#!/usr/bin/env python3
import random, sqlite3, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path.home() / "projects" / "GIT-BASH" / "scripts"))
from v1146_db_core import VRAM_CXL_MAP, db_conn, init_v1146, sync_repo_registry, run_daily_tar_backup
from v1150_github_all_repos_sync import sync_all as sync_github_all

LT, GT = chr(60), chr(62)

def render_html():
    c = db_conn()
    c.row_factory = sqlite3.Row
    vrows = [dict(r) for r in c.execute("SELECT * FROM model_vram_cxl ORDER BY total_gb DESC").fetchall()]
    rrows = [dict(r) for r in c.execute("SELECT * FROM command_center_repos ORDER BY namespace ASC, repo_name ASC").fetchall()]
    brows = [dict(r) for r in c.execute("SELECT * FROM daily_tar_backups_120d ORDER BY archive_id DESC LIMIT 6").fetchall()]
    c.close()

    css = "body{background:#040913;color:#e4f4ff;font-family:Calibri,monospace;margin:0;padding:12px}.card{background:#091526;border:1px solid #183a5e;border-radius:7px;padding:12px;margin-bottom:12px}.btn{display:inline-block;background:#00f5d4;color:#03101c;padding:7px 11px;border-radius:4px;text-decoration:none;font-weight:bold;margin:3px;font-size:12px}.bar{display:flex;height:10px;background:#0d2138;border-radius:4px;overflow:hidden;min-width:130px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:7px;border-bottom:1px solid #142f4d;text-align:left}th{color:#8ecae6}"
    v_tr = ""
    for r in vrows:
        tot = max(0.1, r["total_gb"])
        vp, dp, xp = round(r["vram_gb"]/tot*100, 1), round(r["ddr5_gb"]/tot*100, 1), round(r["cxl_gb"]/tot*100, 1)
        meter = f'{LT}div class="bar"{GT}{LT}div style="width:{vp}%;background:#00f5d4"{GT}{LT}/div{GT}{LT}div style="width:{dp}%;background:#00bbf9"{GT}{LT}/div{GT}{LT}div style="width:{xp}%;background:#ff9f1c"{GT}{LT}/div{GT}{LT}/div{GT}'
        v_tr += f"{LT}tr{GT}{LT}td{GT}{LT}b{GT}{r['model_name']}{LT}/b{GT}{LT}/td{GT}{LT}td{GT}:{r['port']}{LT}/td{GT}{LT}td{GT}{meter}{LT}/td{GT}{LT}td style='color:#00f5d4'{GT}{r['vram_gb']}G{LT}/td{GT}{LT}td style='color:#00bbf9'{GT}{r['ddr5_gb']}G{LT}/td{GT}{LT}td style='color:#ff9f1c'{GT}{r['cxl_gb']}G{LT}/td{GT}{LT}td{GT}{r['pg_rate']} pg/s{LT}/td{GT}{LT}/tr{GT}"

    r_tr = "".join(f"{LT}tr{GT}{LT}td style='color:#00f5d4'{GT}{r['namespace']}{LT}/td{GT}{LT}td{GT}{LT}b{GT}{r['repo_name']}{LT}/b{GT}{LT}/td{GT}{LT}td{GT}{r['branch']} @ {r['head_sha']}{LT}/td{GT}{LT}td{GT}{r['local_path']}{LT}/td{GT}{LT}/tr{GT}" for r in rrows)
    b_tr = "".join(f"{LT}tr{GT}{LT}td{GT}#{r['archive_id']}{LT}/td{GT}{LT}td{GT}{r['archive_name']}{LT}/td{GT}{LT}td{GT}{r['repos_included']} repos{LT}/td{GT}{LT}td style='color:#00f5d4'{GT}{r['size_mb']} MB{LT}/td{GT}{LT}td{GT}{r['sha3_256'][:16]}...{LT}/td{GT}{LT}/tr{GT}" for r in brows)

    links = (
        f'{LT}a class="btn" href="http://localhost:8337"{GT}:8337 10-Model Bridge{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8335"{GT}:8335 120D Mutual-Aid{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8321/?v=249"{GT}:8321 Spatial Core{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/backup"{GT}Create 5-Repo tar.gz Backup Now{LT}/a{GT}'
        f'{LT}a class="btn" href="/act/reg"{GT}Refresh Command Center Repos{LT}/a{GT}'
    )
    return (
        f'{LT}!DOCTYPE html{GT}{LT}html{GT}{LT}head{GT}{LT}meta charset="utf-8"{GT}{LT}meta name="viewport" content="width=device-width,initial-scale=1"{GT}'
        f'{LT}title{GT}ASTRA v1146 // VRAM/CXL + Command Center Repos [:8338]{LT}/title{GT}{LT}style{GT}{css}{LT}/style{GT}{LT}/head{GT}'
        f'{LT}body{GT}<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#06101f;border-bottom:1px solid #00f5d4;padding:8px 12px;margin-bottom:10px;font-family:Calibri,monospace;font-size:12px"><b style="color:#00f5d4;margin-right:6px">ASTRA DECK:</b><a href="http://localhost:8321/?v=249" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8321 Spatial</a><a href="http://localhost:8325" style="color:#e4f4ff;text-decoration:none;padding:3px 7px;border:1px solid #183a5e;border-radius:4px">:8325 HyperMesh</a><a href="http://localhost:8335" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8335 120D-Aid</a><a href="http://localhost:8336" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8336 Power-WAL</a><a href="http://localhost:8337" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8337 10-Models</a><a href="http://localhost:8338" style="color:#00f5d4;text-decoration:none;padding:3px 7px;border:1px solid #00f5d4;border-radius:4px">:8338 VRAM-Repos</a><a href="http://localhost:8366" style="color:#00bbf9;text-decoration:none;padding:3px 7px;border:1px solid #00bbf9;border-radius:4px">:8366 Edge-Crypto</a></div>{LT}div class="card"{GT}{LT}h3 style="margin:0 0 6px 0;color:#00f5d4"{GT}ASTRA v1146 // VRAM/CXL MEMORY BARS, COMMAND CENTER REPOS &amp; 120D TAR.GZ BACKUPS [:8338]{LT}/h3{GT}{links}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}h4 style="margin:0 0 8px 0;color:#00f5d4"{GT}PER-MODEL UVM 64-BIT // VRAM (TEAL) + DDR5 (BLUE) + CXL 3.0 (AMBER){LT}/h4{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}Model{LT}/th{GT}{LT}th{GT}Port{LT}/th{GT}{LT}th{GT}Memory Split{LT}/th{GT}{LT}th{GT}VRAM{LT}/th{GT}{LT}th{GT}DDR5{LT}/th{GT}{LT}th{GT}CXL{LT}/th{GT}{LT}th{GT}Migration{LT}/th{GT}{LT}/tr{GT}{v_tr}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}h4 style="margin:0 0 8px 0;color:#00f5d4"{GT}COMMAND CENTER REPOS (salathaniebrown-prog &amp; salathanielbrown-prog){LT}/h4{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}Namespace{LT}/th{GT}{LT}th{GT}Repository{LT}/th{GT}{LT}th{GT}HEAD{LT}/th{GT}{LT}th{GT}Local Path{LT}/th{GT}{LT}/tr{GT}{r_tr}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}div class="card"{GT}{LT}h4 style="margin:0 0 8px 0;color:#00f5d4"{GT}DAILY COMPRESSED 120-DAY TAR.GZ ARCHIVES{LT}/h4{GT}{LT}table{GT}{LT}tr{GT}{LT}th{GT}ID{LT}/th{GT}{LT}th{GT}Archive{LT}/th{GT}{LT}th{GT}Scope{LT}/th{GT}{LT}th{GT}Size{LT}/th{GT}{LT}th{GT}SHA3-256{LT}/th{GT}{LT}/tr{GT}{b_tr}{LT}/table{GT}{LT}/div{GT}'
        f'{LT}/body{GT}{LT}/html{GT}'
    )

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith("/act/backup"):
            run_daily_tar_backup()
            self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
        if self.path.startswith("/act/reg"):
            sync_repo_registry(); sync_github_all()
            self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
        body = render_html().encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

def bg_worker():
    last_tar = 0.0
    while True:
        now = time.time()
        c = db_conn()
        for m, _, _, _, _, _ in VRAM_CXL_MAP:
            c.execute("UPDATE model_vram_cxl SET pg_rate=?, updated_at=? WHERE model_name=?", (random.randint(980, 1240), now, m))
        c.commit()
        c.close()
        if now - last_tar >= 86400:
            run_daily_tar_backup()
            last_tar = now
        time.sleep(30)

if __name__ == "__main__":
    init_v1146()
    threading.Thread(target=bg_worker, daemon=True).start()
    ReusableServer(("0.0.0.0", 8338), H).serve_forever()
