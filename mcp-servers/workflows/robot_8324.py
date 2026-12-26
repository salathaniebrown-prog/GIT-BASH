import copy
import json
import os
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = os.environ.get("ASTRA_ROBOT_HOST", "127.0.0.1")
PORT = int(os.environ.get("ASTRA_ROBOT_PORT", "8324"))

DEFAULT_WORKFLOWS = [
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

WORKFLOWS = copy.deepcopy(DEFAULT_WORKFLOWS)
BUILD_LOG = []
_LAST_8323 = {}


def _fetch_json(url, timeout=2.0):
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


def apply_build_action(action, step_id=None):
    global WORKFLOWS, BUILD_LOG
    ts = time.strftime("%H:%M:%S")
    if action == "reset":
        WORKFLOWS = copy.deepcopy(DEFAULT_WORKFLOWS)
        BUILD_LOG.insert(0, f"[{ts}] RESET -> All 4 build stages restored to READY")
    elif action == "build_all":
        for wf in WORKFLOWS:
            wf["status"] = "BUILT"
        BUILD_LOG.insert(0, f"[{ts}] FULL BUILD -> All 4 mechanical & kinematic stages verified")
    elif action == "step" and step_id:
        for wf in WORKFLOWS:
            if wf["id"] == step_id:
                wf["status"] = "BUILT"
                BUILD_LOG.insert(0, f"[{ts}] STEP {wf['step']} BUILT -> {wf['name']}")
                break
    del BUILD_LOG[12:]


def build_state():
    global _LAST_8323
    pg = _fetch_json("http://127.0.0.1:8321/api/power_grid", timeout=2.0)
    node = _fetch_json("http://127.0.0.1:8323/", timeout=2.5)
    if isinstance(node, dict) and node.get("ram_mb") is not None:
        _LAST_8323 = node
    elif _LAST_8323:
        node = _LAST_8323
    metrics = _fetch_metrics_summary()
    built_count = sum(1 for w in WORKFLOWS if w["status"] == "BUILT")
    return {
        "ok": True,
        "unit": "ASTRA-ROBOT-8324",
        "port": PORT,
        "ts": time.time(),
        "build_progress": {
            "built": built_count,
            "total": len(WORKFLOWS),
            "log": BUILD_LOG,
        },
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
  <title>ASTRA Robot & Build Visualizer :8324</title>
  <style>
    * { box-sizing: border-box; }
    body { background:#0b1017; color:#e6edf3; font-family:monospace; margin:0; padding:12px; }
    h2 { margin:0 0 10px 0; font-size:15px; color:#58a6ff; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; }
    .toolbar { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
    button { background:#1f6feb; color:#fff; border:1px solid #388bfd; border-radius:6px; padding:6px 10px; font-family:monospace; font-size:12px; cursor:pointer; }
    button.sec { background:#161b22; border-color:#30363d; color:#c9d1d9; }
    button.built { background:#238636; border-color:#2ea043; }
    .top-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:12px; margin-bottom:12px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:10px; }
    .card { background:#111924; border:1px solid #263445; border-radius:8px; padding:10px; }
    canvas { width:100%; height:310px; background:#070b10; border:1px solid #1f2d3d; border-radius:6px; display:block; }
    .sliders { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px; font-size:11px; }
    .sliders input { width:100%; }
    .ok { color:#3fb950; font-weight:bold; }
    .warn { color:#d29922; font-weight:bold; }
    pre { white-space:pre-wrap; word-break:break-word; font-size:11px; margin:6px 0 0 0; color:#b1bac4; }
  </style>
</head>
<body>
  <h2>
    <span>ASTRA ROBOT KINEMATICS & BUILD // :8324</span>
    <span id="prog" class="warn">BUILD: 0/4</span>
  </h2>

  <div class="toolbar">
    <button onclick="sendBuild('build_all')">RUN FULL BUILD (4/4)</button>
    <button class="sec" onclick="toggleSweep()" id="sweepBtn">SWEEP: ON</button>
    <button class="sec" onclick="sendBuild('reset')">RESET ASSEMBLY</button>
  </div>

  <div class="top-grid">
    <div class="card">
      <b>2D Kinematic & Mechanical Assembly Schematic</b>
      <canvas id="bot" width="520" height="310"></canvas>
      <div class="sliders">
        <label>Shoulder (J1): <span id="j1v">-38</span>&deg;
          <input id="j1" type="range" min="-110" max="20" value="-38" oninput="manualAngle()">
        </label>
        <label>Elbow (J2): <span id="j2v">52</span>&deg;
          <input id="j2" type="range" min="-10" max="125" value="52" oninput="manualAngle()">
        </label>
      </div>
    </div>

    <div class="card">
      <b>Build Log & Live Telemetry (:8321 / :8323 / :4319)</b>
      <pre id="buildLog">No build commands executed yet.</pre>
      <pre id="telem">Loading telemetry...</pre>
    </div>
  </div>

  <div id="cards" class="grid">Loading build stages...</div>

  <script>
    let state = null;
    let sweep = true;
    let tPhase = 0;

    function toggleSweep() {
      sweep = !sweep;
      document.getElementById('sweepBtn').textContent = 'SWEEP: ' + (sweep ? 'ON' : 'OFF');
    }

    function manualAngle() {
      sweep = false;
      document.getElementById('sweepBtn').textContent = 'SWEEP: OFF';
      document.getElementById('j1v').textContent = document.getElementById('j1').value;
      document.getElementById('j2v').textContent = document.getElementById('j2').value;
    }

    async function sendBuild(action, stepId) {
      const r = await fetch('/api/build', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: action, step_id: stepId || null})
      });
      state = await r.json();
      renderState();
    }

    function isBuilt(id) {
      if (!state || !state.workflows) return false;
      const f = state.workflows.find(w => w.id === id);
      return f && f.status === 'BUILT';
    }

    function drawRobot() {
      const c = document.getElementById('bot');
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height;
      ctx.clearRect(0, 0, W, H);

      // Blueprint grid
      ctx.strokeStyle = '#111d2b';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const s1 = isBuilt('wf_01_standoff');
      const s2 = isBuilt('wf_02_cable_route');
      const s3 = isBuilt('wf_03_bracket_align');
      const s4 = isBuilt('wf_04_collision_matrix');

      if (sweep) {
        tPhase += 0.035;
        const a1 = Math.round(-42 + Math.sin(tPhase) * 24);
        const a2 = Math.round(58 + Math.cos(tPhase * 1.2) * 26);
        document.getElementById('j1').value = a1;
        document.getElementById('j2').value = a2;
        document.getElementById('j1v').textContent = a1;
        document.getElementById('j2v').textContent = a2;
      }

      const j1 = parseFloat(document.getElementById('j1').value) * Math.PI / 180;
      const j2 = parseFloat(document.getElementById('j2').value) * Math.PI / 180;

      // Base & Stator (Step 3 bracket alignment shift)
      const baseX = 155, baseY = 252;
      const bracketShift = s3 ? 0 : -10;

      // Collision matrix envelope (Step 4)
      ctx.save();
      ctx.beginPath();
      ctx.arc(baseX, baseY - 62, 165, Math.PI * 1.05, Math.PI * 1.98);
      ctx.strokeStyle = s4 ? 'rgba(63,185,80,0.45)' : 'rgba(210,153,34,0.35)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Base pedestal
      ctx.fillStyle = '#1f2d3d';
      ctx.strokeStyle = '#58a6ff';
      ctx.lineWidth = 2;
      ctx.fillRect(baseX - 54, baseY, 108, 22);
      ctx.strokeRect(baseX - 54, baseY, 108, 22);

      // trinity-core Stator & Mounting Bracket
      ctx.fillStyle = s3 ? '#163329' : '#332714';
      ctx.strokeStyle = s3 ? '#3fb950' : '#d29922';
      ctx.fillRect(baseX - 30 + bracketShift, baseY - 46, 60, 46);
      ctx.strokeRect(baseX - 30 + bracketShift, baseY - 46, 60, 46);

      // Modular Standoff (+5.2mm spacer in Step 1)
      const standoffH = s1 ? 22 : 10;
      const shX = baseX + bracketShift;
      const shY = baseY - 46 - standoffH;
      ctx.fillStyle = s1 ? '#3fb950' : '#8b949e';
      ctx.fillRect(shX - 12, shY, 24, standoffH);

      // Upper Arm (L1)
      const L1 = 104;
      const elX = shX + Math.cos(j1) * L1;
      const elY = shY + Math.sin(j1) * L1;

      ctx.strokeStyle = '#58a6ff';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elX, elY);
      ctx.stroke();

      // Forearm (L2)
      const L2 = 92;
      const eeX = elX + Math.cos(j1 + j2) * L2;
      const eeY = elY + Math.sin(j1 + j2) * L2;

      ctx.strokeStyle = '#79c0ff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(elX, elY);
      ctx.lineTo(eeX, eeY);
      ctx.stroke();

      // Cable Harness (Step 2: mesh-30d-bus -> otel-router)
      ctx.save();
      ctx.strokeStyle = s2 ? '#3fb950' : '#f85149';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(baseX - 42, baseY + 6);
      if (s2) {
        ctx.quadraticCurveTo(shX - 38, shY + 12, elX - 10, elY - 12);
      } else {
        ctx.quadraticCurveTo(shX + 16, shY + 26, elX + 8, elY + 14);
      }
      ctx.stroke();
      ctx.restore();

      // Joints & End Effector
      for (const [jx, jy, r] of [[shX, shY, 9], [elX, elY, 7], [eeX, eeY, 6]]) {
        ctx.fillStyle = '#0b1017';
        ctx.strokeStyle = '#e6edf3';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(jx, jy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Callout labels
      ctx.fillStyle = '#8b949e';
      ctx.font = '11px monospace';
      ctx.fillText(s1 ? 'STANDOFF: +5.2mm OK' : 'STANDOFF: 0.0mm (TIGHT)', 12, 18);
      ctx.fillText(s2 ? 'CABLE: REROUTED CLEAR' : 'CABLE: NEAR SENSOR', 12, 34);
      ctx.fillText(s3 ? 'BRACKET: ALIGNED (0mm)' : 'BRACKET: OFFSET (-10mm)', 275, 18);
      ctx.fillText(s4 ? 'COLLISION ENVELOPE: LOCKED' : 'COLLISION ENVELOPE: UNCAL', 275, 34);
      ctx.fillText(`TCP (${Math.round(eeX - baseX)}, ${Math.round(baseY - eeY)})`, eeX + 10, eeY + 4);

      requestAnimationFrame(drawRobot);
    }

    function renderState() {
      if (!state) return;
      const bp = state.build_progress || {built: 0, total: 4, log: []};
      const progEl = document.getElementById('prog');
      progEl.textContent = `BUILD: ${bp.built}/${bp.total}`;
      progEl.className = bp.built === bp.total ? 'ok' : 'warn';

      document.getElementById('buildLog').textContent =
        (bp.log && bp.log.length) ? bp.log.join('\n') : 'Ready to execute build stages 1-4.';

      document.getElementById('telem').textContent = JSON.stringify({
        power_grid: state.power_grid,
        node_8323: state.node_8323,
        otel_accepted: state.otel_metrics['astra_otel_accepted_total'],
        otel_dropped: state.otel_metrics['astra_otel_dropped_total']
      }, null, 2);

      document.getElementById('cards').innerHTML = state.workflows.map(w => {
        const built = w.status === 'BUILT';
        return `<div class="card">
          <b>Step ${w.step}: ${w.name}</b><br>
          Target: ${w.target}<br>
          Action: ${w.action}<br><br>
          Status: <span class="${built ? 'ok' : 'warn'}">${w.status}</span>
          <div style="margin-top:8px;">
            <button class="${built ? 'built' : ''}" onclick="sendBuild('step', '${w.id}')">
              ${built ? 'RE-VERIFY STEP ' + w.step : 'EXECUTE STEP ' + w.step}
            </button>
          </div>
        </div>`;
      }).join('');
    }

    async function refresh() {
      try {
        const r = await fetch('/api/state');
        state = await r.json();
        renderState();
      } catch (e) {}
    }

    refresh();
    setInterval(refresh, 4000);
    requestAnimationFrame(drawRobot);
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
            self._send_bytes(body, "application/json; charset=utf-8")
            return
        body = HTML_PAGE.encode("utf-8")
        self._send_bytes(body, "text/html; charset=utf-8")

    def do_POST(self):
        if self.path.startswith("/api/build"):
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                payload = json.loads(raw.decode("utf-8", errors="replace"))
            except Exception:
                payload = {}
            apply_build_action(payload.get("action"), payload.get("step_id"))
            body = json.dumps(build_state()).encode("utf-8")
            self._send_bytes(body, "application/json; charset=utf-8")
            return
        self.send_error(404)

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    ReusableThreadingHTTPServer((HOST, PORT), Handler).serve_forever()