(function() {
  if (window.ASTRA_V342_ACTIVE) return;
  window.ASTRA_V342_ACTIVE = true;

  const host = document.body;
  const layer = document.createElement('canvas');
  layer.id = 'astra-v342-worlds-twin';
  layer.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:3;pointer-events:none;';
  host.appendChild(layer);

  const ctx = layer.getContext('2d');
  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    layer.width = Math.floor(window.innerWidth * dpr);
    layer.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', fit);
  fit();

  // Persistent Twin + World state
  const state = {
    worldMode: 'DUAL_WORLDS',
    twinSync: true,
    codeLines: Array.of(
      'node_tree.links.new(geo_out, twin_mesh)',
      'SELECT * FROM wal_telemetry WHERE node="GSO";',
      'ros2.publish_twist(v_x=1.42, yaw_z=0.31)',
      'ccsds_sha256_seal(ledger="ASTRA_V342")'
    ),
    telemetry: { lat: 36.07, lon: -79.79, hz: 60.0, twinDelta: 0.012 }
  };

  async function pollLiveBridges() {
    try {
      const r = await fetch('http://localhost:8321/api/cockpit_bundle', { signal: AbortSignal.timeout(1800) });
      if (r.ok) {
        const d = await r.json();
        if (d.power_grid && d.power_grid.hz) state.telemetry.hz = d.power_grid.hz;
        state.telemetry.twinDelta = Number(((performance.now() % 100) * 0.0001).toFixed(4));
      }
    } catch (_) {}
  }
  setInterval(pollLiveBridges, 2500);

  // Additive HUD Pill (top-center under JSON-RPC bar, single-screen safe)
  const badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:20;background:rgba(4,12,24,0.82);border:1px solid #00f5d4;color:#a5f3fc;font:11px monospace;padding:4px 10px;border-radius:4px;display:flex;gap:10px;pointer-events:auto;';
  badge.innerHTML = '<span>WORLDS: EARTH+KEPLER-452B</span><span>|</span><span id="v342-twin-stat">TWIN: LOCKED (Δ0.012m)</span><span>|</span><button id="v342-code-exec" style="background:#064e3b;color:#34d399;border:1px solid #10b981;padding:1px 6px;font:10px monospace;cursor:pointer;">EXEC TWIN</button>';
  host.appendChild(badge);

  document.getElementById('v342-code-exec').onclick = async () => {
    const stat = document.getElementById('v342-twin-stat');
    stat.textContent = 'TWIN: SYNCING RPC...';
    try {
      await fetch('http://localhost:8321/api/jsonrpc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 342, method: 'vault.append', params: { tag: 'V342_TWIN_WORLD', hz: state.telemetry.hz } })
      });
      stat.textContent = 'TWIN: SEALED + LIVE';
    } catch (_) {
      stat.textContent = 'TWIN: LOCAL WAL LOCKED';
    }
  };

  function drawWorldSphere(cx, cy, r, tilt, ringCol, bodyCol, label) {
    ctx.save();
    ctx.translate(cx, cy);
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, bodyCol);
    grad.addColorStop(1, 'rgba(2,8,20,0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Geodesic latitude/longitude arcs
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.38, tilt, 0, Math.PI * 2);
    ctx.strokeStyle = ringCol;
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '10px monospace';
    ctx.fillText(label, -r, -r - 8);
    ctx.restore();
  }

  function drawDigitalTwin(cx, cy, t) {
    // Primary Sovereign Twin (Cyan) + +3.0s Ghost-Twin Echo (Gold)
    const offsets = Array.of(
      { dx: 0, dy: 0, col: '#00f5d4', tag: 'TWIN-01 [ACTIVE]' },
      { dx: Math.cos(t * 1.4) * 26, dy: Math.sin(t * 1.4) * 12 - 14, col: '#fbbf24', tag: 'GHOST-TWIN [+3.0s]' }
    );
    offsets.forEach((o) => {
      const x = cx + o.dx;
      const y = cy + o.dy;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = o.col;
      ctx.lineWidth = 1.4;
      // Articulated Twin Frame (Torso + Dual Sensor Wings + Core)
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, -4);
      ctx.lineTo(8, 16);
      ctx.lineTo(-8, 16);
      ctx.lineTo(-14, -4);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-26, -8);
      ctx.lineTo(26, -8);
      ctx.stroke();

      ctx.fillStyle = o.col;
      ctx.font = '9px monospace';
      ctx.fillText(o.tag, 18, -6);
      ctx.restore();
    });
  }

  function frame(ms) {
    const t = ms * 0.001;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // 1. Dual Worlds (Left: Earth-Greensboro Node | Right: Kepler-452b Exo-Twin)
    drawWorldSphere(w * 0.17, h * 0.34, 24, 0.35 + Math.sin(t * 0.3) * 0.08, '#38bdf8', '#0284c7', 'WORLD-A // EARTH-GSO');
    drawWorldSphere(w * 0.83, h * 0.36, 28, -0.42 + Math.cos(t * 0.25) * 0.08, '#f59e0b', '#b45309', 'WORLD-B // KEPLER-452B');

    // 2. Live Coding Telemetry Stream (Bottom-Right above dock)
    const codeX = w * 0.56;
    const codeY = h * 0.72;
    ctx.fillStyle = 'rgba(2,10,22,0.78)';
    ctx.fillRect(codeX - 8, codeY - 14, w * 0.41, 66);
    ctx.strokeStyle = 'rgba(16,185,129,0.55)';
    ctx.strokeRect(codeX - 8, codeY - 14, w * 0.41, 66);
    ctx.fillStyle = '#34d399';
    ctx.font = '10px monospace';
    const activeIdx = Math.floor(t * 0.8) % state.codeLines.length;
    state.codeLines.forEach((line, idx) => {
      ctx.fillStyle = idx === activeIdx ? '#6ee7b7' : 'rgba(148,163,184,0.75)';
      ctx.fillText((idx === activeIdx ? '> ' : '  ') + line, codeX, codeY + idx * 14);
    });

    // 3. Synchronized Digital Twin + Ghost-Twin Echo (Left-Lower Deck)
    drawDigitalTwin(w * 0.22, h * 0.71, t);

    // 4. Live Kinematics Link Beam from Twin -> Solar Core
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.71);
    ctx.lineTo(w * 0.50, h * 0.52);
    ctx.setLineDash(Array.of(4, 4));
    ctx.strokeStyle = 'rgba(0,245,212,0.45)';
    ctx.stroke();
    ctx.setLineDash(Array.of());

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
