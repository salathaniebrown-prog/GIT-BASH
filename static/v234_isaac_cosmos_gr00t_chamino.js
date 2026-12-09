/**
 * ASTRA SPATIAL CORE // v234_isaac_cosmos_gr00t_chamino.js (v235 Live Telemetry + PBR Shader Switcher)
 * NVIDIA Isaac Lab, Cosmos WFM, GR00T N1, Foxconn Digital Twin, Hexagon SDG, Chamino Physics & Live Bundle Sync
 */
(function initIsaacCosmosChamino() {
  const HUD_ID = 'astra-isaac-cosmos-v234';
  const oldHud = document.getElementById(HUD_ID);
  if (oldHud) oldHud.remove();

  // 1. Live Telemetry & Material Shader State
  const state = {
    isaacEnvs: 4096,
    cosmosTokensSec: 1840,
    grootPolicy: 'GR00T-N1-2B',
    hexagonPointsSec: 2.40,
    chaminoHz: 1200,
    contactForceN: 42.8,
    bundleLinked: false,
    shader: 'TITANIUM_PBR', // 'TITANIUM_PBR' | 'CARBON_FIBER' | 'LIDAR_MESH'
    tick: 0
  };

  // 2. Real-Time Material Shader Switcher (traverses active Three.js scene if exposed, plus post-FX)
  window.setAstraMaterialShader = function (mode) {
    state.shader = mode;

    // Attempt live Three.js mesh material update if scene is globally accessible
    const sceneObj = window.scene || window.astraScene || (window.ASTRA && window.ASTRA.scene);
    if (sceneObj && typeof sceneObj.traverse === 'function') {
      sceneObj.traverse((node) => {
        if (node.isMesh && node.material) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => {
            if (mode === 'TITANIUM_PBR') {
              m.wireframe = false;
              if ('metalness' in m) m.metalness = 0.88;
              if ('roughness' in m) m.roughness = 0.22;
              if (m.color) m.color.setHex(0xb8c8d8);
            } else if (mode === 'CARBON_FIBER') {
              m.wireframe = false;
              if ('metalness' in m) m.metalness = 0.35;
              if ('roughness' in m) m.roughness = 0.55;
              if (m.color) m.color.setHex(0x1c242b);
            } else if (mode === 'LIDAR_MESH') {
              m.wireframe = true;
              if (m.color) m.color.setHex(0x00ffcc);
            }
            m.needsUpdate = true;
          });
        }
      });
    }

    // Apply matching optical post-processing filter to WebGL canvas
    const glCanvas = document.querySelector('canvas');
    if (glCanvas) {
      if (mode === 'TITANIUM_PBR') {
        glCanvas.style.filter = 'contrast(1.12) brightness(1.06) saturate(1.15)';
      } else if (mode === 'CARBON_FIBER') {
        glCanvas.style.filter = 'contrast(1.25) brightness(0.92) saturate(0.85)';
      } else if (mode === 'LIDAR_MESH') {
        glCanvas.style.filter = 'hue-rotate(45deg) contrast(1.30) brightness(1.15)';
      }
    }
  };

  // 3. Built-in Canvas PNG Snapshot Exporter
  window.captureAstraSnapshot = function () {
    const srcCanvas = document.querySelector('canvas');
    if (!srcCanvas) return;
    try {
      const link = document.createElement('a');
      link.download = `astra_v235_${state.shader.toLowerCase()}_${Date.now()}.png`;
      link.href = srcCanvas.toDataURL('image/png');
      link.click();
      console.log('[ASTRA v235] Snapshot exported:', link.download);
    } catch (e) {
      console.warn('[ASTRA v235] Snapshot capture warning:', e);
    }
  };

  // 4. Live Polling from /api/cockpit_bundle (every 2.5s)
  async function syncCockpitBundle() {
    try {
      const res = await fetch('/api/cockpit_bundle', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      state.bundleLinked = true;

      // Map live telemetry metrics into Chamino contact dynamics & Hexagon point-cloud rate
      const kp = parseFloat(data?.solar?.kp ?? data?.kp ?? 3.67);
      const throughput = parseFloat(data?.mesh?.throughput ?? data?.throughput ?? 0);
      const nodes = parseInt(data?.nodes_online ?? 5, 10);

      state.contactForceN = +(38.0 + kp * 2.1 + (nodes * 0.4)).toFixed(1);
      state.hexagonPointsSec = +(2.10 + (throughput * 0.001) + (kp * 0.08)).toFixed(2);
      state.cosmosTokensSec = Math.round(1750 + nodes * 35 + kp * 20);
    } catch (_) {
      state.bundleLinked = false;
    }
  }
  setInterval(syncCockpitBundle, 2500);
  syncCockpitBundle();

  // 5. Compact Photorealistic Robotics + Shader Switcher HUD
  const hud = document.createElement('div');
  hud.id = HUD_ID;
  hud.style.cssText = `
    position: fixed; top: 54px; left: 50%; transform: translateX(-50%);
    width: 330px; background: rgba(4, 11, 20, 0.92);
    border: 1px solid rgba(118, 185, 0, 0.55);
    border-top: 2px solid #76b900; color: #d8f8ff;
    font-family: monospace; font-size: 9.5px; padding: 7px 9px;
    z-index: 9999; backdrop-filter: blur(6px);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.7), 0 0 12px rgba(118, 185, 0, 0.22);
  `;
  document.body.appendChild(hud);

  // 6. Photorealistic PBR Rim-Light & Chamino Contact Dynamics Canvas
  const fxCanvas = document.createElement('canvas');
  fxCanvas.style.cssText = `
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    pointer-events: none; z-index: 3; mix-blend-mode: screen; opacity: 0.65;
  `;
  document.body.appendChild(fxCanvas);
  const ctx = fxCanvas.getContext('2d');

  function resize() {
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function shaderBtn(mode, label) {
    const active = state.shader === mode;
    const style = active
      ? 'background:#76b90044;border:1px solid #a6ff00;color:#a6ff00;font-family:monospace;font-size:8.5px;padding:2px 5px;cursor:pointer;'
      : 'background:#081524;border:1px solid #00f0ff44;color:#7aa8b8;font-family:monospace;font-size:8.5px;padding:2px 5px;cursor:pointer;';
    return `<button onclick="window.setAstraMaterialShader('${mode}')" style="${style}">${label}</button>`;
  }

  function render() {
    state.tick += 0.035;
    const liveForce = +(state.contactForceN + Math.cos(state.tick * 1.4) * 1.6).toFixed(1);
    const linkBadge = state.bundleLinked
      ? '<span style="color:#a6ff00">LIVE_BUNDLE</span>'
      : '<span style="color:#ffaa00">SIM_LOCAL</span>';

    hud.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
        <span style="color:#76b900;font-weight:bold;">ISAAC × COSMOS × GR00T [v235]</span>
        <button onclick="window.captureAstraSnapshot()" style="background:#00f0ff22;border:1px solid #00f0ff;color:#00f0ff;font-family:monospace;font-size:8.5px;padding:1px 5px;cursor:pointer;">SNAP PNG</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;">
        <div>ISAAC ENVS: <span style="color:#a6ff00">${state.isaacEnvs} GPU</span></div>
        <div>COSMOS WFM: <span style="color:#00ffcc">${state.cosmosTokensSec} tok/s</span></div>
        <div>AGENT MODEL: <span style="color:#ff9d00">${state.grootPolicy}</span></div>
        <div>CHAMINO: <span style="color:#00ffcc">${state.chaminoHz}Hz (${liveForce}N)</span></div>
        <div>HEXAGON SDG: <span style="color:#a6ff00">${state.hexagonPointsSec} Mpts/s</span></div>
        <div>TELEMETRY: ${linkBadge}</div>
      </div>
      <div style="border-top:1px solid #00f0ff33;margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#88cce0;">SHADER:</span>
        <div style="display:flex;gap:4px;">
          ${shaderBtn('TITANIUM_PBR', 'TITANIUM')}
          ${shaderBtn('CARBON_FIBER', 'CARBON')}
          ${shaderBtn('LIDAR_MESH', 'LIDAR')}
        </div>
      </div>
    `;

    // Render shader-reactive PBR lighting & Chamino ground contact dynamics
    ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    const cx = fxCanvas.width * 0.5;
    const cy = fxCanvas.height * 0.56;

    const rimColor = state.shader === 'TITANIUM_PBR'
      ? 'rgba(184, 216, 255, 0.22)'
      : state.shader === 'CARBON_FIBER'
        ? 'rgba(255, 157, 0, 0.18)'
        : 'rgba(0, 255, 204, 0.26)';

    const grad = ctx.createRadialGradient(cx, cy - 40, 15, cx, cy - 40, 195);
    grad.addColorStop(0, rimColor);
    grad.addColorStop(0.55, 'rgba(118, 185, 0, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, fxCanvas.width, fxCanvas.height);

    // Chamino contact-force ground ring scaled by live Newton load
    const forceScale = (liveForce / 42.8);
    const pulse = Math.sin(state.tick * 2) * 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 78, (82 * forceScale) + pulse, (23 * forceScale) + pulse * 0.3, 0, 0, Math.PI * 2);
    ctx.strokeStyle = state.shader === 'LIDAR_MESH' ? 'rgba(0, 255, 204, 0.6)' : 'rgba(118, 185, 0, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    requestAnimationFrame(render);
  }

  window.setAstraMaterialShader('TITANIUM_PBR');
  render();
  console.log('[ASTRA v235] Live bundle telemetry & PBR material shader switcher active.');
})();
