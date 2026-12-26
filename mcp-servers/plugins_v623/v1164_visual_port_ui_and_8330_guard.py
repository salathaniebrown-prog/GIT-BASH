import os, sys, json, time, socket, sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
PORTS_TO_MONITOR = [8090, 8321, 8330, 8335, 8336, 8350, 8370, 8380, 8395, 8415]

def probe_ports():
    res = {}
    for p in PORTS_TO_MONITOR:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.12)
        try:
            res[p] = (s.connect_ex(("127.0.0.1", p)) == 0)
        except Exception:
            res[p] = False
        finally:
            s.close()
    return res

def render_visual_port_html(port_num: int) -> str:
    pmap = probe_ports()
    up_cnt = sum(1 for v in pmap.values() if v)
    badges = "".join(
        f'<a href="http://127.0.0.1:{p}" style="text-decoration:none;padding:5px 9px;border-radius:4px;font-weight:bold;font-size:12px;'
        f'background:{"#062e26" if ok else "#2d0b14"};color:{"#00ffd5" if ok else "#fb7185"};'
        f'border:1px solid {"#00ffd5" if ok else "#fb7185"};">:{p} {"UP" if ok else "DOWN"}</a>'
        for p, ok in pmap.items()
    )
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASTRA v1164 LIVE VISUAL PORT NODE :{port_num}</title>
<style>
body{{margin:0;background:#040a14;color:#e0f2fe;font-family:Calibri,sans-serif;padding:12px;}}
.card{{background:rgba(8,18,34,0.96);border:1px solid #00ffd5;border-radius:8px;padding:12px;margin-bottom:10px;}}
.grid{{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}}
button{{background:#082032;color:#00ffd5;border:1px solid #00ffd5;border-radius:4px;padding:5px 10px;font-family:Calibri,sans-serif;font-weight:bold;cursor:pointer;}}
pre{{background:#02060d;border:1px solid #1e293b;border-radius:6px;padding:8px;font-size:11px;color:#7dd3fc;overflow:auto;max-height:240px;}}
</style></head><body>
<div class="card">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
    <strong style="color:#00ffd5;font-size:15px;">ASTRA v1164 VISUAL COMMAND NODE // PORT :{port_num}</strong>
    <span style="color:#38bdf8;font-size:12px;">PORTS ONLINE: {up_cnt}/{len(pmap)} | ZERO-JSON-ONLY MODE</span>
  </div>
  <div class="grid">{badges}</div>
</div>
<div class="card">
  <div style="display:flex;flex-wrap:wrap;gap:6px;">
    <button onclick="runApi('/api/v1152/anatomy')">ELF/PNG/HEX</button>
    <button onclick="runApi('/api/v1154/compiler_pe')">6-PHASE COMPILER/PE</button>
    <button onclick="runApi('/api/v1158/orbital')">LX2160 ORBITAL/QPU</button>
    <button onclick="runApi('/api/v1160/cfs_sb')">cFS SB CCSDS</button>
    <button onclick="runApi('/api/v1161/decode_devboard')">AI STUDIO DEVBOARD</button>
    <button onclick="runApi('/api/v1162/nos3_twin')">NOS3 + ARTEMIS + MAF</button>
    <button onclick="runApi('/api/v1163/export_usd')">OPENUSD .USDA</button>
    <a href="http://127.0.0.1:8321" style="padding:5px 10px;border:1px solid #f59e0b;color:#fbbf24;border-radius:4px;text-decoration:none;font-size:12px;font-weight:bold;">OPEN 3D MESH :8321</a>
    <a href="http://127.0.0.1:8090" style="padding:5px 10px;border:1px solid #a855f7;color:#d8b4fe;border-radius:4px;text-decoration:none;font-size:12px;font-weight:bold;">OPEN COCKPIT :8090</a>
  </div>
  <pre id="out">Click any v1152–v1163 subsystem button above to render live telemetry on port :{port_num}...</pre>
</div>
<script>
async function runApi(path){{
  const out = document.getElementById('out');
  out.textContent = 'Querying http://127.0.0.1:8335' + path + ' ...';
  try{{
    const r = await fetch('http://127.0.0.1:8335' + path);
    const d = await r.json();
    out.textContent = JSON.stringify(d, null, 2);
  }}catch(e){{
    out.textContent = 'Bridge query error: ' + e;
  }}
}}
</script>
</body></html>"""

class VisualPortHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        return
    def do_GET(self):
        if self.path.startswith('/api/v1163/nasa_compute'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_nasa_compute_telemetry
            payload = json.dumps(get_nasa_compute_telemetry()).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return
        if self.path.startswith('/api/v1163/athena_audit'):
            import sys, json
            sys.path.insert(0, os.path.expanduser('~/projects/GIT-BASH'))
            from v1163_radhard_sbc2_athena import get_athena_wal_audit
            payload = json.dumps(get_athena_wal_audit(12)).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(payload)
            return

        port_num = self.server.server_address[1]
        if "format=json" in self.path or self.path.startswith("/api/") or self.path == "/health":
            payload = json.dumps({"version": "v1164", "port": port_num, "status": "ONLINE", "ports": probe_ports()}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(payload)
            return
        html = render_visual_port_html(port_num).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(html)

if __name__ == "__main__":
    p = int(sys.argv[1]) if len(sys.argv) > 1 else 8330
    srv = ThreadingHTTPServer(("0.0.0.0", p), VisualPortHandler)
    srv.serve_forever()
