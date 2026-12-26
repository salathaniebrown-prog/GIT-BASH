(function(){
  if (window.__ASTRA_V351__) return;
  window.__ASTRA_V351__ = true;

  // Hide static glued v346/v349 overlay canvases so true 3D orbiting engine takes over cleanly
  const oldC1 = document.getElementById('astra-v346-spatial-canvas');
  if (oldC1) oldC1.style.display = 'none';
  document.querySelectorAll('canvas').forEach(c => {
    if (c.style.zIndex === '9982') c.style.display = 'none';
  });

  const cv = document.createElement('canvas');
  cv.id = 'astra-v351-orbital-storm';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9984;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  let hw = { load1: '1.42', mem_pct: 74.0, cpu_mhz: 2640, gpu_pct: 52.0, temp_c: 41.2, frames: 70, git_state: 'CLEAN', iss_lat: 36.07, iss_lon: -79.79, pkt_s: 3920 };
  let stormMode = false;

  const btn = document.getElementById('v350-ignite');
  if (btn) {
    btn.textContent = 'IGNITE 3D ORBITAL STORM';
    btn.onclick = async () => {
      stormMode = !stormMode;
      btn.textContent = stormMode ? 'ORBITAL STORM: MAX' : 'IGNITE 3D ORBITAL STORM';
      btn.style.background = stormMode ? '#ff2a6d55' : '#ffb34722';
      await fetch('/api/v349/exec?op=orbital_storm').catch(() => {});
    };
  }

  const bodies = Array.of(
    { name: 'ART-NEU-04 // 74.8 TF/W', shape: 'tri', a: 155, b: 56, tilt: -0.28, spd: 0.72, ang: 0.3, col: '#00f0ff' },
    { name: 'ART-QPU-01 (2028)',       shape: 'tri', a: 185, b: 68, tilt: 0.24,  spd: -0.54, ang: 1.8, col: '#50fa7b' },
    { name: 'ART-SUB-03 (2027)',       shape: 'tri', a: 138, b: 48, tilt: 0.36,  spd: 0.88, ang: 3.4, col: '#00f0ff' },
    { name: 'ART-ORB-02 // 62 TF/W',   shape: 'tri', a: 170, b: 62, tilt: -0.18, spd: -0.63, ang: 4.9, col: '#ffb347' },
    { name: 'MSP-1001 [P1]',           shape: 'orb', a: 118, b: 42, tilt: 0.42,  spd: 1.05, ang: 1.1, col: '#ff4d94' },
    { name: 'MSP-1002 [P2]',           shape: 'orb', a: 126, b: 46, tilt: -0.35, spd: -0.92, ang: 2.6, col: '#ff4d94' },
    { name: 'ALSTRA [SF]',             shape: 'orb', a: 104, b: 36, tilt: 0.15,  spd: 1.18, ang: 4.1, col: '#50fa7b' },
    { name: 'NASA-DSN // KA-BAND',     shape: 'tri', a: 198, b: 74, tilt: -0.12, spd: 0.48, ang: 5.7, col: '#ffd280' }
  );

  let t = 0;
  function frame() {
    const boost = stormMode ? 2.4 : (1.0 + (hw.gpu_pct || 40) / 140.0);
    t += 0.014 * boost;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height, cx = w * 0.50, cy = h * 0.52;

    // 1. Rotating 360-degree Radar Sweep on floor ring
    const sweepAng = t * 1.6;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.72);
    ctx.lineTo(cx + Math.cos(sweepAng) * 165, h * 0.72 + Math.sin(sweepAng) * 34);
    ctx.stroke();

    // 2. High-energy Plasma Arcs from Solar Core
    const arcCount = stormMode ? 6 : 3;
    for (let k = 0; k < arcCount; k++) {
      const a0 = t * 2.1 + k * 2.1;
      const ex = cx + Math.cos(a0) * (75 + Math.sin(t * 5 + k) * 28);
      const ey = cy + Math.sin(a0) * (58 + Math.cos(t * 4 + k) * 22);
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(0,240,255,0.45)' : 'rgba(255,179,71,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo((cx + ex) * 0.5 + Math.sin(t * 9 + k) * 18, (cy + ey) * 0.5 + Math.cos(t * 8) * 18, ex, ey);
      ctx.stroke();
    }

    // 3. True 3D Perspective Orbiting Models (sorted back-to-front by Z depth)
    const proj = bodies.map((b, i) => {
      const th = b.ang + t * b.spd;
      const x0 = Math.cos(th) * b.a;
      const z0 = Math.sin(th) * b.a;
      const y0 = Math.sin(th * 1.5 + b.tilt) * b.b;
      const rx = x0 * Math.cos(b.tilt) - y0 * Math.sin(b.tilt);
      const ry = x0 * Math.sin(b.tilt) + y0 * Math.cos(b.tilt);
      const scale = 340 / (340 + z0);
      return { b, i, sx: cx + rx * scale, sy: cy + ry * scale, z: z0, scale };
    }).sort((u, v) => v.z - u.z);

    proj.forEach(p => {
      const { b, sx, sy, scale } = p;
      const alpha = scale > 1.0 ? 0.96 : 0.55;
      ctx.save();
      ctx.globalAlpha = alpha;

      // Energy tether to core
      ctx.strokeStyle = b.col + '44';
      ctx.lineWidth = 1.1 * scale;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(sx, sy); ctx.stroke();

      // Traveling data photon
      const u = (t * 0.9 + p.i * 0.23) % 1.0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + (sx - cx) * u, cy + (sy - cy) * u, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 3D Scaled Node Glyph
      const r = 6.5 * scale;
      ctx.strokeStyle = b.col;
      ctx.fillStyle = b.col;
      ctx.lineWidth = 1.5;
      if (b.shape === 'tri') {
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r * 0.9, sy + r * 0.75);
        ctx.lineTo(sx - r * 0.9, sy + r * 0.75);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.65, 0, Math.PI * 2); ctx.fill();
      }

      // Live Telemetry Label
      ctx.font = 'bold ' + Math.max(8, Math.round(9.5 * scale)) + 'px monospace';
      ctx.fillStyle = '#e6f9ff';
      ctx.fillText(b.name, sx + r + 5, sy + 3);
      ctx.restore();
    });

    requestAnimationFrame(frame);
  }
  frame();

  // Hydrate EVERY board card with real live numbers
  async function syncAllBoard() {
    const d = await fetch('/api/v351/full_board').then(r => r.json()).catch(() => null);
    if (!d) return;
    hw = d;

    const v350Hw = document.getElementById('v350-hw');
    const v350Wal = document.getElementById('v350-wal');
    const v350Nasa = document.getElementById('v350-nasa');
    if (v350Hw) v350Hw.textContent = 'CPU: ' + d.cpu_mhz + 'MHz // GPU: ' + d.gpu_pct + '% // ' + d.temp_c + 'C';
    if (v350Wal) v350Wal.textContent = 'WAL CKPT: LIVE // ' + d.frames + 'f';
    if (v350Nasa) v350Nasa.textContent = 'NASA ISS: ' + d.iss_lat + ', ' + d.iss_lon;

    const kl = document.getElementById('v349-kl'), pl = document.getElementById('v349-pl'), wl = document.getElementById('v349-wl');
    if (kl) kl.textContent = 'CPU: ' + d.load1 + ' // MEM: ' + d.mem_pct + '%';
    if (pl && d.ports) pl.textContent = '8310:' + (d.ports['8310']?.up?'OK':'DN') + ' 8321:' + (d.ports['8321']?.up?'OK':'DN') + ' 8325:' + (d.ports['8325']?.up?d.ports['8325'].ms+'ms':'DN');
    if (wl) wl.textContent = 'WAL: ' + d.frames + 'f // GIT: ' + d.git_state;

    const rail = document.getElementById('astra-v346-left-graft');
    if (rail) {
      rail.innerHTML = rail.innerHTML
        .replace(/OS LOAD \/ MEM: [^<]+/, 'OS LOAD / MEM: ' + d.load1 + ' // ' + d.mem_pct + '%')
        .replace(/NET \/ VAULT: [^<]+/, 'NET / VAULT: ' + d.pkt_s + ' pkt/s // ' + d.frames + ' WAL')
        .replace(/36\.07°, -79\.79°/, d.iss_lat + '°, ' + d.iss_lon + '°');
    }
  }
  syncAllBoard(); setInterval(syncAllBoard, 1800);
})();