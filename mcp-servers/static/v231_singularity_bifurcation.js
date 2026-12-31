/**
 * ASTRA SPATIAL CORE // v231_singularity_bifurcation.js
 * Models Recursive Self-Improvement (dI/dt) & Probabilistic Societal Bifurcation
 */
(function initSingularityLayer() {
  const HUD_ID = 'astra-singularity-telemetry';
  if (document.getElementById(HUD_ID)) return;

  // 1. Telemetry State & Probabilistic Trajectory Engine
  const state = {
    rsiVelocity: 1.42,       // Recursive Self-Improvement multiplier (dI/dt)
    autonomyIndex: 0.784,    // Human-level -> Superintelligent agent threshold
    divergence: {
      alignedAbundance: 0.64,
      structuralLag: 0.24,
      unboundedDrift: 0.12
    },
    tick: 0
  };

  // 2. Inject Compact Telemetry HUD Panel
  const hud = document.createElement('div');
  hud.id = HUD_ID;
  hud.style.cssText = `
    position: fixed; top: 135px; right: 14px; width: 230px;
    background: rgba(6, 14, 24, 0.85); border: 1px solid #00f0ff55;
    border-left: 3px solid #ff9d00; color: #c8f4ff; font-family: monospace;
    font-size: 10px; padding: 8px; z-index: 9999; pointer-events: none;
    box-shadow: 0 0 12px rgba(0, 240, 255, 0.15);
  `;
  document.body.appendChild(hud);

  // 3. Inject Bifurcation Vector Canvas Overlay
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    pointer-events: none; z-index: 4; opacity: 0.75;
  `;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  // 4. Simulation & Render Loop
  function updateAndRender() {
    state.tick += 0.03;
    // Recursive self-improvement oscillation approaching asymptote
    state.rsiVelocity = +(1.42 + Math.sin(state.tick * 0.5) * 0.18 + (state.tick * 0.001)).toFixed(3);
    state.autonomyIndex = Math.min(0.999, +(0.784 + Math.cos(state.tick * 0.3) * 0.04).toFixed(3));

    // Normalize probabilistic trajectories
    const shift = Math.sin(state.tick * 0.4) * 0.03;
    const pAligned = +(0.64 + shift).toFixed(2);
    const pLag = +(0.24 - shift * 0.5).toFixed(2);
    const pDrift = +(1 - pAligned - pLag).toFixed(2);

    hud.innerHTML = `
      <div style="color:#ff9d00;font-weight:bold;margin-bottom:4px;">
        SINGULARITY // RSI_HORIZON [v231]
      </div>
      <div>RSI VELOCITY (dI/dt): <span style="color:#00ffcc">${state.rsiVelocity}x</span></div>
      <div>AGENT AUTONOMY: <span style="color:#00ffcc">${(state.autonomyIndex * 100).toFixed(1)}%</span></div>
      <div style="border-top:1px solid #00f0ff33;margin:5px 0;padding-top:4px;color:#88cce0;">
        SOCIETAL BIFURCATION [P(t)]
      </div>
      <div>├─ ALIGNED SYMBIOSIS: <span style="color:#00ff88">${(pAligned * 100).toFixed(0)}%</span></div>
      <div>├─ STRUCTURAL LAG:    <span style="color:#ffaa00">${(pLag * 100).toFixed(0)}%</span></div>
      <div>└─ UNBOUNDED DRIFT:   <span style="color:#ff3366">${(pDrift * 100).toFixed(0)}%</span></div>
    `;

    // Draw probabilistic bifurcation arcs from screen center-core
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.46;

    const branches = [
      { prob: pAligned, angle: -0.45, color: 'rgba(0, 255, 136, 0.45)' },
      { prob: pLag,     angle: 0.0,   color: 'rgba(255, 170, 0, 0.45)' },
      { prob: pDrift,   angle: 0.45,  color: 'rgba(255, 51, 102, 0.45)' }
    ];

    branches.forEach((b, idx) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const spread = 140 + b.prob * 120;
      const endX = cx + Math.sin(b.angle + Math.sin(state.tick + idx) * 0.05) * spread;
      const endY = cy - Math.cos(b.angle) * (spread * 0.75);
      ctx.quadraticCurveTo(cx, cy - 60, endX, endY);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5 + b.prob * 3;
      ctx.stroke();

      // Terminal probability node
      ctx.beginPath();
      ctx.arc(endX, endY, 3 + b.prob * 4, 0, Math.PI * 2);
      ctx.fillStyle = b.color.replace('0.45', '0.9');
      ctx.fill();
    });

    requestAnimationFrame(updateAndRender);
  }

  updateAndRender();
  console.log('[ASTRA v231] Singularity & Societal Bifurcation layer active.');
})();
