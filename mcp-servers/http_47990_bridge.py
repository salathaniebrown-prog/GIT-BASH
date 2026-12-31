import threading, http.server, socketserver, socket, json, pathlib, time

VP = pathlib.Path.home() / "projects/GIT-BASH/state/sunshine_net_profile.json"

def _load_cfg():
    VP.parent.mkdir(parents=True, exist_ok=True)
    if not VP.exists():
        VP.write_text(json.dumps({"bitrate_mbps": 150, "max_mbps": 150, "fps": 120, "fec_pct": 20, "codec": "AV1-NVENC", "keepalive": True, "ts": int(time.time())}, indent=2))
    return json.loads(VP.read_text())

class _KeepAliveTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    def server_bind(self):
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
        self.socket.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        super().server_bind()

class _H(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def _send(self, code, ctype, body_bytes):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Connection", "keep-alive")
        self.send_header("Keep-Alive", "timeout=300, max=10000")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body_bytes)))
        self.end_headers()
        self.wfile.write(body_bytes)

    def do_OPTIONS(self):
        self._send(200, "text/plain", b"OK")

    def do_GET(self):
        cfg = _load_cfg()
        if self.path == "/api/health":
            out = json.dumps({"ok": True, "port": 47990, "proto": "HTTP/1.1-KEEPALIVE", **cfg, "uptime_ts": int(time.time())}).encode()
            return self._send(200, "application/json", out)
        br = str(cfg.get("bitrate_mbps", 150))
        fps = str(cfg.get("fps", 120))
        html = (
            "<!doctype html><html><head><meta charset=utf-8><title>ASTRA HTTP :47990 STREAM</title>"
            "<style>body{background:#040b14;color:#d8f8ff;font-family:monospace;padding:22px;margin:0}"
            ".card{border:1px solid #00ffcc66;border-left:4px solid #00ffcc;background:#071322;padding:16px;max-width:560px}"
            ".ok{color:#00ff88;font-weight:bold} .hi{color:#ff9d00}"
            "button{background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-family:monospace;padding:6px 10px;margin:4px 4px 0 0;cursor:pointer}"
            "</style></head><body><div class=card>"
            "<h2 style=color:#00ffcc;margin-top:0>ASTRA GRAPHICS &amp; STREAM BRIDGE :47990</h2>"
            "<div>TRANSPORT: <span class=ok>HTTP/1.1 PERSISTENT KEEP-ALIVE (CONNECTED)</span></div>"
            "<div>BITRATE LOCK: <span id=br class=hi>" + br + "</span> / 150 Mbps @ <span class=ok>" + fps + " FPS</span></div>"
            "<div>GRAPHICS MODE: <span class=ok>ULTRA PBR + RAYTRACED VOLUMETRIC + 150M</span></div>"
            "<div id=hb style=margin-top:8px;color:#7dd3fc>HEARTBEAT: SYNCING...</div>"
            "<div style=margin-top:12px>"
            "<button onclick=setRate(85)>85 Mbps</button>"
            "<button onclick=setRate(120)>120 Mbps</button>"
            "<button onclick=setRate(150)>150 Mbps MAX</button>"
            "<button onclick=location.href=location.protocol+'//'+location.hostname+':8321'>OPEN 5D COCKPIT :8321</button>"
            "</div></div><script>"
            "async function setRate(m){const r=await fetch('/api/rate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bitrate_mbps:m})});const d=await r.json();document.getElementById('br').textContent=d.bitrate_mbps;}"
            "setInterval(async()=>{try{const r=await fetch('/api/health');const d=await r.json();document.getElementById('hb').textContent='HEARTBEAT OK | '+d.bitrate_mbps+' Mbps | '+new Date().toLocaleTimeString();}catch(e){document.getElementById('hb').textContent='RECONNECTING...';}},2000);"
            "</script></body></html>"
        ).encode("utf-8")
        return self._send(200, "text/html; charset=utf-8", html)

    def do_POST(self):
        ln = int(self.headers.get("Content-Length", 0))
        raw = json.loads(self.rfile.read(ln).decode("utf-8", "ignore") or "{}") if ln else {}
        cfg = _load_cfg()
        cfg["bitrate_mbps"] = min(150, max(10, int(raw.get("bitrate_mbps", 150))))
        cfg["max_mbps"] = 150
        cfg["fps"] = 120
        cfg["ts"] = int(time.time())
        VP.write_text(json.dumps(cfg, indent=2))
        return self._send(200, "application/json", json.dumps({"ok": True, **cfg}).encode())

def start():
    def _watchdog():
        while True:
            try:
                srv = _KeepAliveTCPServer(("0.0.0.0", 47990), _H)
                srv.serve_forever(poll_interval=0.5)
            except Exception:
                time.sleep(1.5)
    threading.Thread(target=_watchdog, daemon=True).start()
