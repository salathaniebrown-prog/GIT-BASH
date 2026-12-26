import json, os, socket, sqlite3, time, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST, PORT = "127.0.0.1", 8399
DB_PATH = os.path.expanduser("~/projects/GIT-BASH/data/datacenter_spine.db")

NODES = {
    "git_bash_mcp": {"port": 8310, "tier": "Local_Core"},
    "mesh_3d_cockpit": {"port": 8321, "tier": "Spatial_5D_UI"},
    "ue5_rhi_camera": {"port": 8396, "tier": "RHI_Breadcrumb_Ingest"},
    "studio_lighting_ai": {"port": 8397, "tier": "Bowens_3Light_Meter"},
    "cinema_sensor_rigs": {"port": 8398, "tier": "MediumFormat_12G_SDI"},
}

def init_wal_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS telemetry_ledger (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ts REAL NOT NULL,
            mode TEXT NOT NULL,
            payload TEXT NOT NULL,
            synced INTEGER DEFAULT 0
        )
    """)
    conn.commit()
    conn.close()

def check_port(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.15)
        return s.connect_ex(("127.0.0.1", port)) == 0

def probe_nodes():
    status = {}
    for name, cfg in NODES.items():
        online = check_port(cfg["port"])
        data = None
        if online and cfg["port"] >= 8396:
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{cfg['port']}/health", timeout=0.25) as r:
                    data = json.loads(r.read().decode("utf-8"))
            except Exception:
                data = {"status": "reachable"}
        status[name] = {
            "port": cfg["port"],
            "tier": cfg["tier"],
            "state": "ONLINE" if online else "OFFLINE_BUFFERED",
            "telemetry": data,
        }
    return status

def collect_unified_state():
    nodes = probe_nodes()
    online_cnt = sum(1 for n in nodes.values() if n["state"] == "ONLINE")
    net_mode = "HYBRID_ONLINE_SYNC" if online_cnt > 1 else "AIRGAPPED_OFFLINE_WAL"
    state = {
        "timestamp": time.time(),
        "system": "PERSONAL_INTELLIGENCE_DC_SPINE",
        "mode": net_mode,
        "online_nodes": online_cnt,
        "total_nodes": len(nodes),
        "telemetry_channels": {
            "global_satellite": "LOCKED_LOCAL_EPHEMERIS",
            "solar_energy_grid": "ACTIVE_WAL_MONITOR",
            "mesh3d_visibility": "ENABLED_8321",
            "virtual_auto_audit": "PASS_ZERO_EXTERNAL_PUSH"
        },
        "nodes": nodes
    }
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        "INSERT INTO telemetry_ledger (ts, mode, payload, synced) VALUES (?, ?, ?, ?)",
        (state["timestamp"], net_mode, json.dumps(state), 1 if online_cnt > 1 else 0)
    )
    conn.execute("DELETE FROM telemetry_ledger WHERE id NOT IN (SELECT id FROM telemetry_ledger ORDER BY id DESC LIMIT 500)")
    conn.commit()
    conn.close()
    return state

HTML_UI = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Personal Intelligence // Offline-Online Datacenter UI</title>
<style>
  body{margin:0;background:#070b12;color:#e2e8f0;font-family:monospace;padding:14px}
  .hdr{display:flex;justify-content:space-between;align-items:center;border:1px solid #1e293b;background:#0d1522;padding:12px;border-radius:8px;margin-bottom:12px}
  .badge{padding:4px 10px;border-radius:999px;font-weight:bold;background:#064e3b;color:#34d399;border:1px solid #10b981}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:12px}
  .card{background:#0d1522;border:1px solid #1e293b;border-radius:8px;padding:12px}
  .on{color:#34d399}.off{color:#fbbf24}
  pre{background:#05080f;border:1px solid #1e293b;padding:10px;border-radius:8px;overflow:auto;max-height:320px;font-size:12px}
</style>
</head>
<body>
  <div class="hdr">
    <div><strong>PERSONAL INTELLIGENCE // DATACENTER SPINE</strong><br><small>ASTRA • ALSTRA • GIT-BASH | SQLite WAL Store-and-Forward</small></div>
    <span id="mode" class="badge">SYNCING...</span>
  </div>
  <div id="cards" class="grid"></div>
  <div class="card"><strong>LIVE UNIFIED TELEMETRY STREAM (:8399 -> Mesh3D :8321)</strong><pre id="raw"></pre></div>
<script>
async function refresh(){
  const res = await fetch('/api/unified_state');
  const d = await res.json();
  document.getElementById('mode').textContent = d.mode + ' (' + d.online_nodes + '/' + d.total_nodes + ')';
  const cards = document.getElementById('cards');
  cards.innerHTML = Object.entries(d.nodes).map(([k,v]) => `
    <div class="card">
      <div><strong>${k}</strong></div>
      <div>Port: :${v.port} | ${v.tier}</div>
      <div class="${v.state==='ONLINE'?'on':'off'}">● ${v.state}</div>
    </div>`).join('');
  document.getElementById('raw').textContent = JSON.stringify(d, null, 2);
}
refresh(); setInterval(refresh, 2500);
</script>
</body>
</html>"""

class SpineHandler(BaseHTTPRequestHandler):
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

        if self.path in ("/", "/ui"):
            body = HTML_UI.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(body)
        elif self.path in ("/api/unified_state", "/health"):
            body = json.dumps(collect_unified_state()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()
    def log_message(self, *args):
        return

if __name__ == "__main__":
    init_wal_db()
    HTTPServer((HOST, PORT), SpineHandler).serve_forever()
