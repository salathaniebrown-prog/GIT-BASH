(function() {
  if (window.ASTRA_V343_ACTIVE) return;
  window.ASTRA_V343_ACTIVE = true;

  const host = document.body;
  const nodes = Array.of();
  let buildMode = false;

  // 1. Compact Floating Control Strip (Top-Left under telemetry)
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;top:128px;left:10px;z-index:25;display:flex;flex-direction:column;gap:5px;font:10px monospace;pointer-events:auto;';
  bar.innerHTML = `
    <button id="v343-ray-btn" style="background:rgba(4,16,32,0.88);color:#38bdf8;border:1px solid #0284c7;padding:4px 8px;border-radius:3px;cursor:pointer;text-align:left;">[WORLD-BUILD: OFF]</button>
    <button id="v343-sbx-btn" style="background:rgba(4,16,32,0.88);color:#34d399;border:1px solid #059669;padding:4px 8px;border-radius:3px;cursor:pointer;text-align:left;">[SANDBOX RUNNER]</button>
    <div id="v343-unitree-tag" style="background:rgba(4,16,32,0.82);color:#fbbf24;border:1px solid #d97706;padding:3px 7px;border-radius:3px;">UNITREE H1/G1: 7-DoF LOCK</div>
  `;
  host.appendChild(bar);

  // 2. Collapsible Live Python/Bash Sandbox Drawer (No viewport scroll)
  const drawer = document.createElement('div');
  drawer.style.cssText = 'display:none;position:fixed;top:210px;left:10px;width:270px;z-index:30;background:rgba(2,8,20,0.95);border:1px solid #10b981;border-radius:4px;padding:8px;font:10px monospace;color:#d1fae5;pointer-events:auto;';
  drawer.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
      <span>SANDBOX // PY+BASH -> TWIN</span>
      <span id="v343-sbx-close" style="cursor:pointer;color:#f87171;">[X]</span>
    </div>
    <textarea id="v343-code-in" rows="4" style="width:100%;background:#030712;color:#6ee7b7;border:1px solid #065f46;font:10px monospace;padding:4px;box-sizing:border-box;">print("TWIN_PULSE_OK", round(36.07*1.0, 2))</textarea>
    <div style="display:flex;gap:6px;margin-top:5px;">
      <button id="v343-run-py" style="flex:1;background:#065f46;color:#ecfdf5;border:1px solid #10b981;padding:3px;cursor:pointer;">RUN PYTHON</button>
      <button id="v343-run-sh" style="flex:1;background:#1e3a8a;color:#dbeafe;border:1px solid #3b82f6;padding:3px;cursor:pointer;">RUN BASH</button>
    </div>
    <pre id="v343-sbx-out" style="margin:5px 0 0;max-height:58px;overflow:auto;color:#a7f3d0;white-space:pre-wrap;">READY // SQLITE WAL SYNCED</pre>
  `;
  host.appendChild(drawer);

  document.getElementById('v343-sbx-btn').onclick = () => {
    drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
  };
  document.getElementById('v343-sbx-close').onclick = () => { drawer.style.display = 'none'; };

  async function execSandbox(lang) {
    const out = document.getElementById('v343-sbx-out');
    const code = document.getElementById('v343-code-in').value;
    out.textContent = 'EXECUTING ON LOCAL NODE...';
    try {
      const r = await fetch('http://localhost:8325/api/v343/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, code })
      });
      const d = await r.json();
      out.textContent = d.output || 'DONE';
    } catch (e) {
      out.textContent = 'EXEC ERR: ' + e.message;
    }
  }
  document.getElementById('v343-run-py').onclick = () => execSandbox('python');
  document.getElementById('v343-run-sh').onclick = () => execSandbox('bash');

  // 3. Interactive Raycast World-Builder (Click/Tap viewport to persist structures in SQLite WAL)
  const rayBtn = document.getElementById('v343-ray-btn');
  rayBtn.onclick = () => {
    buildMode = !buildMode;
    rayBtn.textContent = buildMode ? '[WORLD-BUILD: ON (TAP)]' : '[WORLD-BUILD: OFF]';
    rayBtn.style.borderColor = buildMode ? '#38bdf8' : '#0284c7';
  };

  window.addEventListener('pointerdown', async (ev) => {
    if (!buildMode || ev.target.closest('button,textarea,div[id^="v343"]')) return;
    const nx = +(ev.clientX / window.innerWidth).toFixed(4);
    const ny = +(ev.clientY / window.innerHeight).toFixed(4);
    const node = { nx, ny, kind: nodes.length % 2 === 0 ? 'TOWER-NEXUS' : 'TERRAIN-PYLON', ts: Date.now() };
    nodes.push(node);
    try {
      await fetch('http://localhost:8325/api/v343/world_node', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(node)
      });
    } catch (_) {}
  });

  // Load persisted SQLite WAL world nodes on boot
  fetch('http://localhost:8325/api/v343/world_nodes')
    .then((r) => r.ok ? r.json() : { nodes: Array.of() })
    .then((d) => { if (Array.isArray(d.nodes)) d.nodes.forEach((n) => nodes.push(n)); })
    .catch(() => {});

  // 4. Overlay Canvas for Raycast Structures + Unitree H1/G1 Articulated Twin (Synced to :8310)
  const ov = document.createElement('canvas');
  ov.id = 'astra-v343-overlay';
  ov.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:4;pointer-events:none;';
  host.appendChild(ov);
  const ctx = ov.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ov.width = Math.floor(window.innerWidth * dpr);
    ov.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', fit);
  fit();

  let jointPhase = 0;
  setInterval(async () => {
    try {
      const r = await fetch('http://localhost:8310/rpc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 343, method: 'ros2.introspect', params: {} }),
        signal: AbortSignal.timeout(1500)
      });
      if (r.ok) {
        jointPhase += 0.45;
        document.getElementById('v343-unitree-tag').textContent = 'UNITREE H1/G1: :8310 SYNC';
      }
    } catch (_) {}
  }, 2500);

  function drawUnitreeH1(cx, cy, t) {
    const sway = Math.sin(t * 1.8 + jointPhase) * 6;
    const armAngle = -0.55 + Math.cos(t * 2.1) * 0.28;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;

    // Head + Visor
    ctx.strokeRect(-7, -46, 14, 10);
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(-5, -43, 10, 3);

    // Titanium Torso
    ctx.beginPath();
    ctx.moveTo(-12, -34);
    ctx.lineTo(12, -34);
    ctx.lineTo(9, -6);
    ctx.lineTo(-9, -6);
    ctx.closePath();
    ctx.stroke();

    // 7-DoF OpenVLA Right Manipulator Arm -> [GRASP LOCK]
    const elbowX = 16 + sway * 0.4;
    const elbowY = -20;
    const tcpX = elbowX + Math.cos(armAngle) * 18;
    const tcpY = elbowY + Math.sin(armAngle) * 18;
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(tcpX, tcpY);
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.fillRect(tcpX - 3, tcpY - 3, 6, 6);
    ctx.font = '9px monospace';
    ctx.fillText('UNITREE H1/G1 [GRASP]', -34, 34);

    // Left Arm + Dual Bipedal Legs
    ctx.beginPath();
    ctx.moveTo(-12, -30);
    ctx.lineTo(-18, -12);
    ctx.moveTo(-6, -6);
    ctx.lineTo(-9 + sway * 0.3, 18);
    ctx.moveTo(6, -6);
    ctx.lineTo(9 - sway * 0.3, 18);
    ctx.stroke();
    ctx.restore();
  }

  function loop(ms) {
    const t = ms * 0.001;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Render Persistent SQLite WAL Raycast Structures
    nodes.forEach((n, idx) => {
      const x = n.nx * w;
      const y = n.ny * h;
      const pulse = 10 + Math.sin(t * 3 + idx) * 2;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(x - pulse * 0.5, y - pulse, pulse, pulse * 1.4);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '8px monospace';
      ctx.fillText(n.kind + '#' + (idx + 1), x + 8, y - 4);
    });

    // Render Articulated Unitree H1/G1 Twin on Right-Lower Deck
    drawUnitreeH1(w * 0.82, h * 0.65, t);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
