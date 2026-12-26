#!/usr/bin/env python3
import json, os, socket, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
LT, GT = chr(60), chr(62)

# Full consolidated service map across your PM2 ecosystem (compressed into 1 RAM-safe process)
MULTIPLEX_SERVICES = [
    (8080, "alstra-unified-3d-hologram", "ALSTRA Unified Platform // 3D Hologram Mesh"),
    (8081, "alstra-cockpit-8081", "ALSTRA Cockpit Node 8081"),
    (8082, "alstra-cockpit-8082", "ALSTRA Cockpit Node 8082"),
    (8085, "alstra-main-armor", "ALSTRA Main Armor Shield"),
    (8086, "alstra-ports-mesh", "ALSTRA Ports Mesh Router"),
    (8098, "hud-host-8098", "HUD Host Telemetry Bus"),
    (8100, "unified-router", "Unified JSON/HTML Mesh Router"),
    (8182, "salathanie-wal-8182", "Salathanie SQLite WAL Spine"),
    (8230, "alstra-ws-8230", "ALSTRA WebSocket Telemetry Bridge"),
    (8310, "git-bash-mcp", "GIT-BASH MCP Control Plane"),
    (8350, "astra-8350", "ASTRA Sovereign Core 8350"),
    (8374, "v921-28port-anchor", "28-Port Datacenter Anchor"),
    (8443, "alstra-team-hub", "ALSTRA Team Hub Gateway"),
    (5000, "jp-mesh-5000", "JP-Mesh 5000 Sovereign Node"),
    (3001, "jarvis-enterprise-3001", "JARVIS Enterprise Telemetry Spine"),
]

def check_ports():
    out = {}
    for p in (8080, 8081, 8082, 8085, 8086, 8090, 8098, 8100, 8182, 8230, 8310, 8321, 8325, 8350, 8366, 8374, 8395, 8443, 5000, 3001):
        with socket.socket() as s:
            s.settimeout(0.15)
            out[p] = "ONLINE" if s.connect_ex(("127.0.0.1", p)) == 0 else "STANDBY"
    return out

def render_visual_deck(port, svc_name, title):
    st = check_ports()
    online_cnt = sum(1 for v in st.values() if v == "ONLINE")
    css = "body{background:#040811;color:#d8f3ff;font-family:monospace;margin:0;padding:12px}.top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;border:1px solid #163a5f;background:#081224;padding:10px 14px;border-radius:6px;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:12px}.tile{background:#09162b;border:1px solid #1b436b;border-radius:5px;padding:8px;font-size:11px}.on{border-color:#00f5d4;color:#00f5d4}.btn{display:inline-block;background:#00f5d4;color:#03101c;padding:6px 10px;border-radius:4px;text-decoration:none;font-weight:bold;margin:3px;font-size:11px}"
    tiles = "".join(
        f'{LT}div class="tile {"on" if st[p]=="ONLINE" else ""}"{GT}{LT}b{GT}:{p}{LT}/b{GT} — {st[p]}{LT}/div{GT}'
        for p in sorted(st.keys())
    )
    svg = (
        f'{LT}svg viewBox="0 0 520 170" style="width:100%;background:#050b16;border:1px solid #163a5f;border-radius:6px;margin-bottom:12px"{GT}'
        f'{LT}circle cx="260" cy="85" r="56" fill="none" stroke="#00f5d4" stroke-width="1.2" stroke-dasharray="4,3"/{GT}'
        f'{LT}circle cx="260" cy="85" r="34" fill="#091b34" stroke="#00bbf9" stroke-width="1.5"/{GT}'
        f'{LT}text x="260" y="82" text-anchor="middle" fill="#00f5d4" font-size="11" font-weight="bold"{GT}v1138 MUX{LT}/text{GT}'
        f'{LT}text x="260" y="97" text-anchor="middle" fill="#ffffff" font-size="9"{GT}{online_cnt}/{len(st)} PORTS{LT}/text{GT}'
        f'{LT}text x="20" y="30" fill="#00f5d4" font-size="10"{GT}3D COCKPIT :8321{LT}/text{GT}'
        f'{LT}text x="20" y="148" fill="#00bbf9" font-size="10"{GT}HYPER-MESH :8325{LT}/text{GT}'
        f'{LT}text x="395" y="30" fill="#ff9f1c" font-size="10"{GT}EDGE-CLOUD :8366{LT}/text{GT}'
        f'{LT}text x="395" y="148" fill="#00f5d4" font-size="10"{GT}HOLOGRAM :8080{LT}/text{GT}'
        f'{LT}/svg{GT}'
    )
    links = (
        f'{LT}a class="btn" href="http://localhost:8321"{GT}:8321 3D Cockpit{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8325"{GT}:8325 Hyper-Mesh{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8366"{GT}:8366 Edge-Cloud{LT}/a{GT}'
        f'{LT}a class="btn" href="http://localhost:8080"{GT}:8080 Hologram{LT}/a{GT}'
    )
    return (
        f'{LT}!DOCTYPE html{GT}{LT}html{GT}{LT}head{GT}{LT}meta charset="utf-8"{GT}'
        f'{LT}meta name="viewport" content="width=device-width,initial-scale=1"{GT}'
        f'{LT}title{GT}ASTRA v1138 // {title}{LT}/title{GT}{LT}style{GT}{css}{LT}/style{GT}{LT}/head{GT}'
        f'{LT}body{GT}{LT}div class="top"{GT}{LT}div{GT}{LT}b style="color:#00f5d4"{GT}{title} [:{port}]{LT}/b{GT}'
        f'{LT}div style="font-size:11px;color:#8ecae6"{GT}Service: {svc_name} | Compressed Single-PID RAM Engine{LT}/div{GT}{LT}/div{GT}'
        f'{LT}div{GT}{links}{LT}/div{GT}{LT}/div{GT}{svg}{LT}div class="grid"{GT}{tiles}{LT}/div{GT}{LT}/body{GT}{LT}/html{GT}'
    )

class ReusableServer(ThreadingHTTPServer):
    allow_reuse_address = True

def make_handler(port, svc_name, title):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a): pass
        def do_GET(self):
            accept = self.headers.get("Accept", "")
            if "application/json" in accept and "text/html" not in accept:
                body = json.dumps({"ok": True, "port": port, "service": svc_name, "ports": check_ports()}).encode("utf-8")
                ctype = "application/json"
            else:
                body = render_visual_deck(port, svc_name, title).encode("utf-8")
                ctype = "text/html; charset=utf-8"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
    return H

def serve(port, svc_name, title):
    # Strictly additive: never steal a port already bound by an existing server
    with socket.socket() as s:
        s.settimeout(0.2)
        if s.connect_ex(("127.0.0.1", port)) == 0:
            return
    try:
        ReusableServer(("0.0.0.0", port), make_handler(port, svc_name, title)).serve_forever()
    except OSError:
        pass

if __name__ == "__main__":
    for p, name, title in MULTIPLEX_SERVICES:
        threading.Thread(target=serve, args=(p, name, title), daemon=True).start()
    while True:
        time.sleep(30)
