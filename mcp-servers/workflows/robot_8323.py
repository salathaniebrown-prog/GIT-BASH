import json
import os
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = os.environ.get("ASTRA_ROBOT_HOST", "127.0.0.1")
PORT = int(os.environ.get("ASTRA_ROBOT_PORT", "8323"))

WORKFLOWS = [
    {
        "id": "wf_01_standoff",
        "step": 1,
        "name": "Modular Standoffs & Spacers (+5.2mm)",
        "target": "Shoulder Swivel & Armature Pivot",
        "action": "Apply +5.2mm clearance offset and verify bushing seating",
        "status": "READY",
    },
    {
        "id": "wf_02_cable_route",
        "step": 2,
        "name": "Mesh Transceiver & Cable Reroute",
        "target": "mesh-30d-bus -> otel-router",
        "action": "Enforce non-overlapping cable path clear of sensor housing",
        "status": "READY",
    },
    {
        "id": "wf_03_bracket_align",
        "step": 3,
        "name": "Structural Re-alignment & Bracket Shift",
        "target": "trinity-core Stator & Mounting Brackets",
        "action": "Loosen slotted fasteners, shift bracket offset, re-torque",
        "status": "READY",
    },
    {
        "id": "wf_04_collision_matrix",
        "step": 4,
        "name": "Collision Matrix Calibration",
        "target": "Joint Envelope & Limit Bounds",
        "action": "Validate software joint limits and overlap clearance envelope",
        "status": "READY",
    },
]


def _fetch_json(url, timeout=1.5):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", errors="replace"))
    except Exception:
        return {}


def _fetch_metrics_summary(url="http://127.0.0.1:4319/metrics", timeout=1.0):
    summary = {}
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            for line in resp.read().decode("utf-8", errors="replace").splitlines():
                if line.startswith("astra_otel_") and not line.startswith("#"):
                    parts = line.rsplit(" ", 1)
                    if len(parts) == 2:
                        summary[parts[0]] = parts[1]
    except Exception:
        pass
    return summary


def build_state():
    pg = _fetch_json("http://127.0.0.1:8321/api/power_grid", timeout=1.5)
    metrics = _fetch_metrics_summary()
    return {
        "ok": True,
        "unit": "ASTRA-SWARM-8322",
        "port": PORT,
        "ts": time.time(),
        "telemetry": {
            "grid_stress": pg.get("grid_stress", "NOMINAL"),
            "frequency_hz": pg.get("frequency_hz", 60.0),
            "regional_load_mw": pg.get("regional_load_mw"),
            "geomagnetic_kp": pg.get("geomagnetic_kp"),
            "otel_metrics": metrics,
        },
        "workflows": WORKFLOWS,
    }


HTML_PAGE = """<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>ASTRA Robot Workflow Port :8323</title>
  <style>
    body { background:#0b1017; color:#e6edf3; font-family:monospace; margin:0; padding:16px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; }
    .card { background:#111924; border:1px solid #263445; border-radius:8px; padding:12px; }
    .ok { color:#3fb950; }
    pre { white-space:pre-wrap; word-break:break-word; font-size:12px; }
  </style>
</head>
<body>
  <h2>ASTRA UNIT // CLEAN WORKFLOW PORT (:8323)</h2>
  <div id="app" class="grid">Loading...</div>
  <script>
    async function refresh() {
      const r = await fetch('/api/state');
      const d = await r.json();
      const wfHtml = d.workflows.map(w =>
        `<div class="card"><b>Step ${w.step}: ${w.name}</b><br>Target: ${w.target}<br>Action: ${w.action}<br>Status: <span class="ok">${w.status}</span></div>`
      ).join('');
      document.getElementById('app').innerHTML =
        `<div class="card"><b>Live Model & OTel Telemetry</b><pre>${JSON.stringify(d.telemetry, null, 2)}</pre></div>` + wfHtml;
    }
    refresh();
    setInterval(refresh, 4000);
  </script>
<script src="/static/v791_pod_telemetry.js" defer></script>
<script src="/static/v792_pod_cluster.js" defer></script>
<script src="/static/v793_pod_raycast_inspector.js" defer></script>
<script src="/static/v794_pod_camera_glide.js" defer></script>
<script src="/static/v795_quad_workflow_badge.js" defer></script>
<script src="/static/v796_colossus_winbot_nodes.js" defer></script>
<script src="/static/v797_pdu_dcgm_runai_hud.js" defer></script>
</body>
</html>
"""


class Handler(BaseHTTPRequestHandler):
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

        if self.path.startswith("/api/state"):
            body = json.dumps(build_state()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        body = HTML_PAGE.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    server.serve_forever()