#!/usr/bin/env python3
import subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
sys.path.insert(0, str(ROOT / "scripts"))
from v1132_core import init_v1132, seal_batch, burst_failover, get_state

LT = chr(60)
GT = chr(62)

def el(tag, body="", attr=""):
    sp = f" {attr}" if attr else ""
    return f"{LT}{tag}{sp}{GT}{body}{LT}/{tag}{GT}"

def build_svg():
    s = f'{LT}svg viewBox="0 0 540 210" style="width:100%;background:#060d18;border:1px solid #183656;border-radius:6px"{GT}'
    s += f'{LT}line x1="150" y1="55" x2="270" y2="105" stroke="#00f5d4" stroke-width="2"/{GT}'
    s += f'{LT}line x1="150" y1="155" x2="270" y2="105" stroke="#00f5d4" stroke-width="2"/{GT}'
    s += f'{LT}line x1="270" y1="105" x2="390" y2="55" stroke="#00bbf9" stroke-width="2" stroke-dasharray="5,4"/{GT}'
    s += f'{LT}line x1="270" y1="105" x2="390" y2="155" stroke="#ff9f1c" stroke-width="2"/{GT}'
    boxes = [
        (15, 25, "#00f5d4", "DC-ALPHA-EDGE-01", "Greensboro | 512x H100"),
        (15, 125, "#00f5d4", "DC-BETA-EDGE-02", "Piedmont | 512x H100"),
        (385, 25, "#00bbf9", "CLOUD-BURST-AWS", "us-east-1 | 64x H200"),
        (385, 125, "#ff9f1c", "CLOUD-BURST-GCP", "us-east4 | 32x B200"),
    ]
    for x, y, col, t1, t2 in boxes:
        s += f'{LT}rect x="{x}" y="{y}" width="140" height="58" rx="6" fill="#0b192c" stroke="{col}" stroke-width="1.5"/{GT}'
        s += f'{LT}text x="{x+10}" y="{y+24}" fill="#ffffff" font-size="11" font-weight="bold"{GT}{t1}{LT}/text{GT}'
        s += f'{LT}text x="{x+10}" y="{y+42}" fill="{col}" font-size="9"{GT}{t2}{LT}/text{GT}'
    s += f'{LT}circle cx="270" cy="105" r="34" fill="#0d2138" stroke="#00f5d4" stroke-width="2"/{GT}'
    s += f'{LT}text x="270" y="102" text-anchor="middle" fill="#00f5d4" font-size="10" font-weight="bold"{GT}MESH{LT}/text{GT}'
    s += f'{LT}text x="270" y="116" text-anchor="middle" fill="#ffffff" font-size="9"{GT}:8366{LT}/text{GT}'
    return s + f"{LT}/svg{GT}"

def build_page(port, title):
    st = get_state()
    css = "body{background:#050a12;color:#e6f4ff;font-family:Calibri,sans-serif;margin:0;padding:12px}.card{background:#0a1526;border:1px solid #183656;border-radius:8px;padding:12px;margin-bottom:12px}.btn{display:inline-block;background:#00f5d4;color:#03101c;padding:8px 12px;border-radius:5px;text-decoration:none;font-weight:bold;margin:4px 6px 4px 0;font-size:13px}.warn{background:#ff4d6d;color:#fff}.pill{display:inline-block;border:1px solid #00f5d4;color:#00f5d4;padding:3px 8px;border-radius:12px;font-size:12px;margin-right:6px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:7px;border-bottom:1px solid #15314f;text-align:left}th{color:#8ecae6}"
    head = el("head", f'{LT}meta charset="utf-8"{GT}{LT}meta name="viewport" content="width=device-width,initial-scale=1"{GT}' + el("title", f"ASTRA v1132 :{port}") + el("style", css))
    nav = (
        el("a", "[:8321] Cockpit", 'class="btn" href="http://127.0.0.1:8321"') +
        el("a", "[:8325] Crypto Lab", 'class="btn" href="http://127.0.0.1:8325"') +
        el("a", "[:8366] Edge-Cloud Mesh", 'class="btn" href="http://127.0.0.1:8366"')
    )
    acts = (
        el("a", "Seal SHA3-256 Batch", 'class="btn" href="/act/seal"') +
        el("a", "Trigger >80% Cloud Burst", 'class="btn warn" href="/act/burst"') +
        el("a", "Sync 5 Repos", 'class="btn" href="/act/sync"')
    )
    pills = "".join(el("span", f":{p} {st['ports'][p]}", 'class="pill"') for p in (8321, 8325, 8366))
    top = el("div", el("h3", f"ASTRA v1132 // {title} [:{port}]", 'style="margin:0 0 8px 0;color:#00f5d4"') + el("div", pills, 'style="margin-bottom:8px"') + nav + el("div", acts), 'class="card"')

    n_rows = el("tr", el("th", "Node") + el("th", "Region") + el("th", "Compute") + el("th", "Load") + el("th", "RTT") + el("th", "Yield") + el("th", "Status"))
    for n in st["nodes"]:
        n_rows += el("tr", el("td", el("b", n["node_id"])) + el("td", n["region"]) + el("td", n["gpus"]) + el("td", f"{n['load_pct']}%") + el("td", f"{n['latency_ms']}ms") + el("td", f"${n['hourly_yield_usd']:.2f}/hr") + el("td", n["status"]))

    b_rows = el("tr", el("th", "Batch") + el("th", "Chain") + el("th", "Txs") + el("th", "Volume") + el("th", "Merkle Root"))
    for b in st["batches"]:
        b_rows += el("tr", el("td", f"#{b['batch_id']}") + el("td", b["chain"]) + el("td", f"{b['tx_count']:,}") + el("td", f"${b['volume_usd']:,.2f}") + el("td", b["merkle_root"][:16] + "..."))

    body = el("body", top + el("div", el("h4", "LIVE EDGE-TO-CLOUD OPTICAL TOPOLOGY", 'style="margin:0 0 8px 0;color:#00f5d4"') + build_svg(), 'class="card"') + el("div", el("h4", "SOVEREIGN EDGE & CLOUD NODES", 'style="margin:0 0 8px 0;color:#00f5d4"') + el("table", n_rows), 'class="card"') + el("div", el("h4", "SHA3-256 CRYPTO SETTLEMENT LEDGER", 'style="margin:0 0 8px 0;color:#00f5d4"') + el("table", b_rows), 'class="card"'))
    return f"{LT}!DOCTYPE html{GT}" + el("html", head + body)

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True

def make_handler(port, title):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            if self.path.startswith("/act/seal"):
                seal_batch()
                self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
            if self.path.startswith("/act/burst"):
                burst_failover()
                self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
            if self.path.startswith("/act/sync"):
                sh = ROOT / "scripts" / "penta_repo_sync.sh"
                if sh.exists(): subprocess.Popen(["bash", str(sh), "feat(v1132): visual workflow checkpoint"])
                self.send_response(302); self.send_header("Location", "/"); self.end_headers(); return
            html = build_page(port, title).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html)))
            self.end_headers()
            self.wfile.write(html)
    return H

def serve(port, title):
    while True:
        try:
            ReusableServer(("0.0.0.0", port), make_handler(port, title)).serve_forever()
        except OSError:
            time.sleep(2)

if __name__ == "__main__":
    init_v1132()
    for p, t in ((8366, "Hybrid Edge-Cloud & Crypto Mesh"),):
        threading.Thread(target=serve, args=(p, t), daemon=True).start()
    while True:
        time.sleep(15)
