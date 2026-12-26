// --- ASTRA v570 PROCEDURAL UV CONDUITS, GPU PARTICLES & LIVE BASH PULSE SPEED ---
(function () {
  if (window.__V570_GPU_FLOW__) return;
  window.__V570_GPU_FLOW__ = true;

  const flow = {
    pulseSpeed: 1.4,
    burstEnergy: 0.0,
    lastCommitHash: '',
    activeTask: 'IDLE_HEARTBEAT'
  };
  window.__ASTRA_FLOW__ = flow;

  // Map live code execution, :8330 AE runs, and Git commits directly to conduit velocity
  setInterval(() => {
    const s46 = window.__ASTRA_V546__ || {};
    const s47 = window.__ASTRA_V547__ || {};
    const git = window.__ASTRA_GIT__ || {};

    let targetSpeed = 1.2;
    if (s46.gridFailoverSec > 0) {
      targetSpeed = 4.6;
      flow.activeTask = '90S_BBU_20GEN_SURGE';
    } else if ((s47.backend || '').includes('RUNNING')) {
      targetSpeed = 5.2;
      flow.activeTask = 'PYTORCH_AE_COMPRESS';
    } else if (s46.mode === 'DIFFUSION') {
      targetSpeed = 3.4;
      flow.activeTask = 'DIFFUSION_DENOISE';
    } else if (s46.mode === 'INFERENCE') {
      targetSpeed = 3.0;
      flow.activeTask = 'ASTRA_177B_INFER';
    } else {
      flow.activeTask = '3000_FIBER_SYNC';
    }

    const c0 = (git.commits && git.commits[0]) || '';
    if (c0 && c0 !== flow.lastCommitHash) {
      flow.lastCommitHash = c0;
      flow.burstEnergy = 1.0;
    }
    flow.burstEnergy = Math.max(0, flow.burstEnergy - 0.03);
    flow.pulseSpeed += ((targetSpeed + flow.burstEnergy * 3.5) - flow.pulseSpeed) * 0.15;
  }, 120);

  // GPU-style particle pool streaming along procedural UV conduits
  const particles = Array.from({ length: 96 }, (_, i) => ({
    lane: i % 8,
    u: (i * 0.137) % 1,
    size: 1.8 + (i % 3) * 0.9,
    isPower: i % 4 === 0
  }));

  let phase = 0;
  let lastT = performance.now();

  function renderProceduralConduits(now) {
    const dt = Math.min(0.05, (now - lastT) * 0.001);
    lastT = now;
    phase += dt * flow.pulseSpeed * 0.45;

    const cvs = document.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      if (ctx) {
        const w = cvs.width, h = cvs.height;
        const vx = w * 0.5, vy = h * 0.44;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 8 Procedural Bezier Conduits (4x 3000-Strand Fiber Trunks + 4x Solar/BBU Power Busbars)
        const lanes = [
          { sx: w * 0.06, sy: h * 0.16, cx: vx - 90, cy: vy - 95, ex: vx - 18, ey: vy - 18, pwr: false },
          { sx: w * 0.94, sy: h * 0.16, cx: vx + 90, cy: vy - 95, ex: vx + 18, ey: vy - 18, pwr: false },
          { sx: w * 0.05, sy: h * 0.78, cx: vx - 130, cy: vy + 75, ex: vx - 24, ey: vy + 20, pwr: false },
          { sx: w * 0.95, sy: h * 0.78, cx: vx + 130, cy: vy + 75, ex: vx + 24, ey: vy + 20, pwr: false },
          { sx: w * 0.14, sy: h * 0.12, cx: vx - 45, cy: vy - 120, ex: vx - 8, ey: vy - 26, pwr: true },
          { sx: w * 0.86, sy: h * 0.12, cx: vx + 45, cy: vy - 120, ex: vx + 8, ey: vy - 26, pwr: true },
          { sx: w * 0.12, sy: h * 0.84, cx: vx - 70, cy: vy + 115, ex: vx - 12, ey: vy + 28, pwr: true },
          { sx: w * 0.88, sy: h * 0.84, cx: vx + 70, cy: vy + 115, ex: vx + 12, ey: vy + 28, pwr: true }
        ];

        // 1. Custom Shader-Style Procedural UV Conduit Glow
        lanes.forEach((L, idx) => {
          const grad = ctx.createLinearGradient(L.sx, L.sy, L.ex, L.ey);
          const uShift = (phase + idx * 0.12) % 1;
          const baseCol = L.pwr ? '255, 190, 11' : '0, 245, 212';
          grad.addColorStop(0, `rgba(${baseCol}, 0.08)`);
          grad.addColorStop(Math.max(0.05, Math.min(0.95, uShift)), `rgba(${baseCol}, 0.55)`);
          grad.addColorStop(1, `rgba(${baseCol}, 0.16)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = L.pwr ? 2.2 : 1.5;
          ctx.beginPath();
          ctx.moveTo(L.sx, L.sy);
          ctx.quadraticCurveTo(L.cx, L.cy, L.ex, L.ey);
          ctx.stroke();
        });

        // 2. GPU Particle Stream Along Procedural UV Coordinates
        particles.forEach(pt => {
          pt.u = (pt.u + dt * flow.pulseSpeed * (pt.isPower ? 0.55 : 0.72)) % 1;
          const L = lanes[pt.lane];
          const u = pt.u, inv = 1 - u;
          const px = inv * inv * L.sx + 2 * inv * u * L.cx + u * u * L.ex;
          const py = inv * inv * L.sy + 2 * inv * u * L.cy + u * u * L.ey;

          const glow = ctx.createRadialGradient(px, py, 0, px, py, pt.size * 3.4);
          if (pt.isPower) {
            glow.addColorStop(0, 'rgba(255, 235, 150, 0.95)');
            glow.addColorStop(0.45, 'rgba(255, 190, 11, 0.55)');
            glow.addColorStop(1, 'rgba(255, 190, 11, 0)');
          } else {
            glow.addColorStop(0, 'rgba(210, 255, 252, 0.95)');
            glow.addColorStop(0.45, 'rgba(0, 245, 212, 0.55)');
            glow.addColorStop(1, 'rgba(0, 245, 212, 0)');
          }
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, pt.size * 3.4, 0, Math.PI * 2);
          ctx.fill();
        });

        // 3. Live Execution-to-Pulse Velocity Badge
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = 'rgba(2, 10, 18, 0.82)';
        ctx.fillRect(vx - 155, h * 0.72 + 4, 310, 16);
        ctx.strokeStyle = '#ffbe0b';
        ctx.strokeRect(vx - 155, h * 0.72 + 4, 310, 16);
        ctx.fillStyle = '#ffbe0b';
        ctx.fillText(`UV SHADER FLOW: ${flow.pulseSpeed.toFixed(2)}x | EXEC: ${flow.activeTask}`, vx - 148, h * 0.72 + 15);

        ctx.restore();
      }
    }
    requestAnimationFrame(renderProceduralConduits);
  }

  requestAnimationFrame(renderProceduralConduits);
})();
