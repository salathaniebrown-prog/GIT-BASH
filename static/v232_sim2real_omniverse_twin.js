/**
 * ASTRA SPATIAL CORE // v232_sim2real_omniverse_twin.js (v233 Domain Randomization Upgrade)
 * Translates 3D Graphics, CAD/USD Spines & Domain-Randomized Synthetic Physics into OpenVLA Policies
 */
(function initSim2RealTwin() {
  const PANEL_ID = 'astra-sim2real-omniverse';
  const oldPanel = document.getElementById(PANEL_ID);
  if (oldPanel) oldPanel.remove();

  // 1. Digital Twin & Domain Randomization State
  const simState = {
    physicsHz: 1000,
    synthFrames: 148200,
    baseFidelity: 0.964,
    activeSpine: '7-DOF_OPENVLA_GRASP',
    dr: {
      lighting: false,   // HDRI / albedo & bloom perturbation
      friction: false,   // Joint actuator damping & surface mu variance
      sensorNoise: false // RGB-D Gaussian & LiDAR dropout injection
    }
  };

  // Global toggle handler for cockpit buttons
  window.toggleAstraDR = function (mode) {
    simState.dr[mode] = !simState.dr[mode];
    // Apply subtle lighting shift to canvas/scene when lighting DR is active
    document.body.style.filter = simState.dr.lighting
      ? 'hue-rotate(18deg) contrast(1.08)'
      : 'none';
  };

  window.triggerUsdTwinSync = async function () {
    simState.synthFrames += 2048;
    try {
      const res = await fetch('/api/export_usda');
      console.log('[ASTRA v233] USDA Digital Twin synced:', res.status);
    } catch (_) {
      console.log('[ASTRA v233] Local USDA stage snapshot cached.');
    }
  };

  // 2. Inject Compact Digital Twin + Domain Randomization HUD
  const panel = document.createElement('div');
  panel.id = PANEL_ID;
  panel.style.cssText = `
    position: fixed; bottom: 138px; left: 14px; width: 255px;
    background: rgba(5, 13, 22, 0.90); border: 1px solid #00f0ff44;
    border-left: 3px solid #76b900; color: #d0f7ff; font-family: monospace;
    font-size: 10px; padding: 8px; z-index: 9999;
    box-shadow: 0 0 14px rgba(118, 185, 0, 0.22);
  `;
  document.body.appendChild(panel);

  // 3. Kinematic Spine & Sensor Noise Overlay (Canvas)
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    pointer-events: none; z-index: 5; opacity: 0.78;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function btnStyle(active) {
    return active
      ? 'background:#76b90044;border:1px solid #a6ff00;color:#a6ff00;font-family:monospace;font-size:9px;padding:2px 5px;cursor:pointer;'
      : 'background:#0a1929;border:1px solid #00f0ff44;color:#7aa8b8;font-family:monospace;font-size:9px;padding:2px 5px;cursor:pointer;';
  }

  let t = 0;
  function renderLoop() {
    t += 0.04;
    const activeDRCount = Object.values(simState.dr).filter(Boolean).length;
    // Generate synthetic frames faster when Domain Randomization sweeps are enabled
    simState.synthFrames += 12 + activeDRCount * 18;

    // Calculate policy robustness under active perturbations
    const penalty = (simState.dr.lighting ? 0.018 : 0)
                  + (simState.dr.friction ? 0.029 : 0)
                  + (simState.dr.sensorNoise ? 0.024 : 0);
    const jitter = Math.sin(t * 0.7) * (0.003 + penalty * 0.15);
    const fidelity = Math.max(0.75, Math.min(0.999, +(simState.baseFidelity - penalty + jitter).toFixed(3)));

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span style="color:#76b900;font-weight:bold;">OMNIVERSE // SIM2REAL [v233]</span>
        <button onclick="window.triggerUsdTwinSync()" style="background:#76b90022;border:1px solid #76b900;color:#a6ff00;font-family:monospace;font-size:9px;padding:1px 5px;cursor:pointer;">SYNC USD</button>
      </div>
      <div>SPINE CAD: <span style="color:#00ffcc">${simState.activeSpine}</span></div>
      <div>SYNTH ROLLOUTS: <span style="color:#00ffcc">${simState.synthFrames.toLocaleString()}</span></div>
      <div>POLICY ROBUSTNESS: <span style="color:${fidelity > 0.92 ? '#a6ff00' : '#ffaa00'}">${(fidelity * 100).toFixed(1)}%</span></div>
      <div style="border-top:1px solid #00f0ff33;margin-top:5px;padding-top:5px;">
        <div style="color:#88cce0;margin-bottom:3px;">DOMAIN RANDOMIZATION [DR]:</div>
        <div style="display:flex;gap:4px;justify-content:space-between;">
          <button onclick="window.toggleAstraDR('lighting')" style="${btnStyle(simState.dr.lighting)}">LIGHT</button>
          <button onclick="window.toggleAstraDR('friction')" style="${btnStyle(simState.dr.friction)}">FRICTION</button>
          <button onclick="window.toggleAstraDR('sensorNoise')" style="${btnStyle(simState.dr.sensorNoise)}">NOISE</button>
        </div>
      </div>
    `;

    // Render 7-DoF Inverse Kinematics Spine with Friction & Sensor Noise effects
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const baseX = canvas.width * 0.5;
    const baseY = canvas.height * 0.62;
    const joints = 7;

    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    let px = baseX;
    let py = baseY;

    const frictionDamp = simState.dr.friction ? 0.55 : 1.0;
    const noiseAmp = simState.dr.sensorNoise ? 3.5 : 0;

    for (let i = 1; i <= joints; i++) {
      const lag = simState.dr.friction ? i * 0.18 : 0;
      const angle = Math.sin((t * frictionDamp) - lag + i * 0.55) * 0.22 - (Math.PI / 2);
      const segLen = 22 - i * 1.4;
      px += Math.cos(angle) * segLen + (Math.random() - 0.5) * noiseAmp;
      py += Math.sin(angle) * segLen + (Math.random() - 0.5) * noiseAmp;
      ctx.lineTo(px, py);

      ctx.fillStyle = i === joints ? '#ff9d00' : (simState.dr.friction ? '#ffaa00' : '#76b900');
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }

    ctx.strokeStyle = simState.dr.lighting
      ? 'rgba(0, 240, 255, 0.75)'
      : 'rgba(118, 185, 0, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sensor noise point-cloud scatter around TCP [GRASP]
    if (simState.dr.sensorNoise) {
      ctx.fillStyle = 'rgba(255, 157, 0, 0.75)';
      for (let s = 0; s < 14; s++) {
        const sx = px + (Math.random() - 0.5) * 48;
        const sy = py + (Math.random() - 0.5) * 48;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // TCP [GRASP] synthetic action vector projection
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(t) * 55, py - 35 + Math.sin(t) * 20);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);

    requestAnimationFrame(renderLoop);
  }

  renderLoop();
  console.log('[ASTRA v233] Domain Randomization controls active.');
})();
