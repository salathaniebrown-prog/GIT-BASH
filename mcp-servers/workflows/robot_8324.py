import json
import os
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = os.environ.get("ASTRA_ROBOT_HOST", "127.0.0.1")
PORT = int(os.environ.get("ASTRA_ROBOT_PORT", "8324"))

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


_LAST_8323 = {}


def build_state():
    global _LAST_8323
    pg = _fetch_json("http://127.0.0.1:8321/api/power_grid", timeout=2.0)
    node = _fetch_json("http://127.0.0.1:8323/", timeout=2.5)
    if isinstance(node, dict) and node.get("ram_mb") is not None:
        _LAST_8323 = node
    elif _LAST_8323:
        node = _LAST_8323
    metrics = _fetch_metrics_summary()
    return {
        "ok": True,
        "unit": "ASTRA-ROBOT-8324",
        "port": PORT,
        "ts": time.time(),
        "power_grid": {
            "region": pg.get("region"),
            "frequency_hz": pg.get("frequency_hz"),
            "grid_stress": pg.get("grid_stress", "NOMINAL"),
        },
        "node_8323": {
            "ram_mb": node.get("ram_mb"),
            "temp_c": node.get("temp_c"),
            "vault_count": node.get("vault_count"),
            "master": node.get("master"),
            "ports": node.get("ports", {}),
        },
        "otel_metrics": metrics,
        "workflows": WORKFLOWS,
    }


HTML_PAGE = """<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ASTRA Robot Diagnostics :8324</title>
  <style>
    body { background:#0b1017; color:#e6edf3; font-family:monospace; margin:0; padding:16px; }
    h2 { margin:0 0 12px 0; font-size:16px; color:#58a6ff; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; }
    .card { background:#111924; border:1px solid #263445; border-radius:8px; padding:12px; }
    .ok { color:#3fb950; font-weight:bold; }
    pre { white-space:pre-wrap; word-break:break-word; font-size:12px; margin:8px 0 0 0; }
  </style>
</head>
<body>
  <h2>ASTRA ROBOT DIAGNOSTICS // CLEAN PORT :8324</h2>
  <div id="app" class="grid">Loading...</div>
  <script>
    async function refresh() {
      const r = await fetch('/api/state');
      const d = await r.json();
      const wfHtml = d.workflows.map(w =>
        `<div class="card"><b>Step ${w.step}: ${w.name}</b><br>Target: ${w.target}<br>Action: ${w.action}<br>Status: <span class="ok">${w.status}</span></div>`
      ).join('');
      document.getElementById('app').innerHTML =
        `<div class="card"><b>Power Grid (:8321) & Node (:8323)</b><pre>${JSON.stringify({power_grid: d.power_grid, node_8323: d.node_8323}, null, 2)}</pre></div>` +
        `<div class="card"><b>OTel Metrics (:4319)</b><pre>${JSON.stringify(d.otel_metrics, null, 2)}</pre></div>` +
        wfHtml;
    }
    refresh();
    setInterval(refresh, 4000);
  </script>
</body>
</html>
"""


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class Handler(BaseHTTPRequestHandler):
    def _send_bytes(self, body, content_type):
        try:
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            return

    def do_GET(self):
        if self.path.startswith("/api/state"):
            body = json.dumps(build_state()).encode("utf-8")
            self._send_bytes(body, "application/json; charset=utf-8")
            return
        body = HTML_PAGE.encode("utf-8")
        self._send_bytes(body, "text/html; charset=utf-8")

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    ReusableThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
