from http.server import SimpleHTTPRequestHandler, HTTPServer
from pathlib import Path
import os

BASE = Path.home() / "projects/GIT-BASH"
INDEX = BASE / "forensic_8090.html"

INDEX.write_text("""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ASTRA DC-ALPHA Dual Split Cockpit (:8090 + :8321)</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; padding:10px; background:#060b14; color:#e0f7fa; font-family:monospace; }
  .top-bar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; }
  h2 { color:#00e5ff; font-size:14px; margin:0; }
  .ctrl-row { display:inline-flex; flex-wrap:wrap; align-items:center; gap:6px; font-size:11px; }
  .split-btn { background:#003344; color:#00ffaa; border:1px solid #00ffaa; border-radius:4px; padding:3px 8px; font-family:monospace; font-size:10.5px; font-weight:bold; cursor:pointer; }
  .preset-btn { background:#111d33; color:#80deea; border:1px solid #00838f; border-radius:3px; padding:2px 6px; font-family:monospace; font-size:10px; cursor:pointer; }
  input[type=range] { accent-color:#00e5ff; width:110px; cursor:pointer; }
  .grid { display:grid; grid-template-columns:1fr; gap:10px; }
  .grid.split { grid-template-columns:1fr 1fr; }
  @media (max-width: 760px) { .grid.split { grid-template-columns:1fr; } }
  .pane { background:rgba(12,22,38,0.95); border:1px solid rgba(0,229,255,0.35); border-radius:6px; padding:8px; display:flex; flex-direction:column; gap:6px; }
  .pane-title { font-size:11px; color:#80deea; border-bottom:1px solid rgba(0,229,255,0.2); padding-bottom:4px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:6px; }
  iframe { width:100%; height:460px; border:1px solid rgba(180,120,255,0.35); border-radius:4px; background:#03060c; transition:height 0.15s ease; }
</style>
</head>
<body>
  <div class="top-bar">
    <h2>ASTRA DC-ALPHA-TERMUX // DUAL SPLIT COMMAND COCKPIT (:8090 &lt;-&gt; :8321)</h2>
    <div class="ctrl-row">
      <span>3D HEIGHT: <strong id="h-val">460px</strong></span>
      <input id="h-slider" type="range" min="360" max="760" step="20" value="460">
      <button type="button" class="preset-btn" data-h="460">460px</button>
      <button type="button" class="preset-btn" data-h="680">680px</button>
      <button id="reload-3d" type="button" class="preset-btn">↻ RELOAD 3D</button>
      <button id="toggle-split" type="button" class="split-btn">SINGLE / SPLIT VIEW</button>
    </div>
  </div>
  <div id="cockpit-grid" class="grid split">
    <div class="pane">
      <div class="pane-title"><span>LEFT PANE: 3D SPATIAL MESH &amp; DEMO WAVE (:8321)</span><a href="http://localhost:8321" target="_blank" style="color:#e0aaff;">OPEN FULL ↗</a></div>
      <iframe id="mesh-frame" src="http://localhost:8321" title="3D Spatial Mesh Cockpit"></iframe>
    </div>
    <div class="pane">
      <div class="pane-title"><span>RIGHT PANE: FORENSIC MERKLE &amp; ZERO-TRUST HUD (:8090)</span><a href="http://localhost:8335/api/v1127/full_status_card" target="_blank" style="color:#00ffaa;">RAW JSON ↗</a></div>
      <div id="hud-dock"><div id="v1098-ad-row"></div></div>
    </div>
  </div>
  <script>
    const frame = document.getElementById('mesh-frame');
    const slider = document.getElementById('h-slider');
    const hVal = document.getElementById('h-val');
    function setFrameHeight(px) {
      frame.style.height = px + 'px';
      slider.value = px;
      hVal.textContent = px + 'px';
    }
    slider.oninput = function () { setFrameHeight(this.value); };
    document.querySelectorAll('.preset-btn[data-h]').forEach(function (b) {
      b.onclick = function () { setFrameHeight(this.getAttribute('data-h')); };
    });
    document.getElementById('reload-3d').onclick = function () {
      frame.src = 'http://localhost:8321/?t=' + Date.now();
    };
    document.getElementById('toggle-split').onclick = function () {
      document.getElementById('cockpit-grid').classList.toggle('split');
    };
  </script>
  <script src="/static/ad_defense_hud_v1098.js"></script>
  <script src="/static/dc_fabric_hud_v1102.js"></script>
  <script src="/static/sdn_hud_v1120.js"></script>
  <script src="/static/forensic_8090_card.js"></script>
</body>
</html>
""", encoding="utf-8")

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE), **kwargs)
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

        if self.path in ("/", "/index.html"): self.path = "/forensic_8090.html"
        return super().do_GET()
    def log_message(self, *a): pass

if __name__ == "__main__":
    os.chdir(str(BASE))
    HTTPServer(("0.0.0.0", 8090), Handler).serve_forever()
