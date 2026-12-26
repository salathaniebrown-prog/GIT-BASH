(function(){
  if (window.__ASTRA_V346_GRAFT__) return;
  window.__ASTRA_V346_GRAFT__ = true;

  const LT = String.fromCharCode(60);
  const GT = String.fromCharCode(62);

  // 1. Add missing left-rail v88 telemetry & Hyper-Mesh control card without touching existing nodes
  const rail = document.createElement('div');
  rail.id = 'astra-v346-left-graft';
  rail.style.cssText = 'position:fixed;top:228px;left:10px;width:198px;z-index:9990;font-family:monospace;font-size:9.5px;line-height:1.32;color:#cfefff;pointer-events:auto;';
  rail.innerHTML = [
    LT+'div style="border-left:2px solid #ff5577;padding-left:6px;margin-bottom:5px;background:rgba(6,12,24,0.68);"'+GT,
      LT+'div style="color:#7fb8d8;font-size:8px;"'+GT+'THREAT VECTOR'+LT+'/div'+GT,
      LT+'div style="color:#ff6b8b;font-weight:bold;"'+GT+'1814 CATALOGED // SHIELDED'+LT+'/div'+GT,
    LT+'/div'+GT,
    LT+'div style="border-left:2px solid #00f0ff;padding-left:6px;margin-bottom:5px;background:rgba(6,12,24,0.68);"'+GT,
      LT+'div style="color:#7fb8d8;font-size:8px;"'+GT+'ISS ORBIT // USGS'+LT+'/div'+GT,
      LT+'div'+GT+'36.07°, -79.79° // 14 QUAKES'+LT+'/div'+GT,
    LT+'/div'+GT,
    LT+'div style="border-left:2px solid #00f0ff;padding-left:6px;margin-bottom:5px;background:rgba(6,12,24,0.68);"'+GT,
      LT+'div style="color:#7fb8d8;font-size:8px;"'+GT+'ASTRA MSP // PSA'+LT+'/div'+GT,
      LT+'div style="color:#6ef3ff;"'+GT+'3 OPEN // ASTRA_MSP_LIVE'+LT+'/div'+GT,
    LT+'/div'+GT,
    LT+'div style="border-left:2px solid #ffb347;padding-left:6px;margin-bottom:5px;background:rgba(6,12,24,0.68);"'+GT,
      LT+'div style="color:#7fb8d8;font-size:8px;"'+GT+'HORIZON // EXO+ARTIFACTS'+LT+'/div'+GT,
      LT+'div style="color:#ffd280;"'+GT+'3 WORLDS // 5 ARTIFACTS'+LT+'/div'+GT,
    LT+'/div'+GT,
    LT+'div style="border:1px solid #1e4b6e;border-radius:6px;padding:6px 7px;background:rgba(7,15,28,0.84);margin-top:6px;"'+GT,
      LT+'div style="color:#00f0ff;font-weight:bold;margin-bottom:3px;"'+GT+'REAL-DATA HYPER-MESH // V88+345'+LT+'/div'+GT,
      LT+'div'+GT+'OS LOAD / MEM: 1.20 // 78.0%'+LT+'/div'+GT,
      LT+'div'+GT+'NET / VAULT: 3876 pkt/s // 323 JSON'+LT+'/div'+GT,
      LT+'div style="color:#50fa7b;"'+GT+'GIT TREE: CLEAN'+LT+'/div'+GT,
      LT+'div style="color:#8be9fd;margin-bottom:5px;"'+GT+'NODE: TAP ANY CORE VERTEX'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;flex-wrap:wrap;"'+GT,
        LT+'button id="v346-shed" style="background:#0d2b3e;border:1px solid #00f0ff88;color:#7ef9ff;font-size:8.5px;padding:2px 5px;border-radius:3px;cursor:pointer;"'+GT+'SHED RAM'+LT+'/button'+GT,
        LT+'button id="v346-coins" style="background:#0d2b3e;border:1px solid #00f0ff88;color:#7ef9ff;font-size:8.5px;padding:2px 5px;border-radius:3px;cursor:pointer;"'+GT+'VERIFY COINS'+LT+'/button'+GT,
        LT+'button id="v346-lock" style="background:#3a1222;border:1px solid #ff557788;color:#ff8da1;font-size:8.5px;padding:2px 5px;border-radius:3px;cursor:pointer;"'+GT+'SLEEP & LOCK'+LT+'/button'+GT,
      LT+'/div'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(rail);

  // 2. Additive transparent spatial overlay (orange upper thermal cluster + cyan grid + artifact triangles)
  const cv = document.createElement('canvas');
  cv.id = 'astra-v346-spatial-canvas';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9980;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');

  const artifacts = [
    { rx: 0.77, ry: 0.36, label: 'ART-NEU-04 // 74.8 TF/W', col: '#00f0ff' },
    { rx: 0.88, ry: 0.44, label: 'ART-QPU-01 (2028)', col: '#00f0ff' },
    { rx: 0.34, ry: 0.70, label: 'ART-SUB-03 (2027)', col: '#00f0ff' },
    { rx: 0.47, ry: 0.73, label: 'ART-ORB-02 // 62 TF/W', col: '#00f0ff' }
  ];
  const mspNodes = [
    { rx: 0.65, ry: 0.38, label: 'MSP-1002 [P2]', col: '#ff4d94' },
    { rx: 0.76, ry: 0.48, label: 'MSP-1001 [P1]', col: '#ff4d94' },
    { rx: 0.37, ry: 0.61, label: 'ALSTRA [SF]', col: '#50fa7b' }
  ];
  const embers = Array.from({ length: 34 }, (_, i) => ({
    a: (i / 34) * Math.PI * 2,
    r: 18 + (i % 7) * 14,
    s: 0.004 + (i % 5) * 0.0015
  }));

  function resize() {
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  let t = 0;
  function draw() {
    t += 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height;

    // Subtle perspective mesh lines matching v88 lower spatial plane
    ctx.strokeStyle = 'rgba(0, 220, 255, 0.11)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 45, h * 0.48);
      ctx.lineTo(w * 0.5 + i * 135, h * 0.82);
      ctx.stroke();
    }

    // Upper-center amber thermal cluster (CPU LOAD 1M / GIT WORKING TREE: CLEAN)
    const cx = w * 0.50, cy = h * 0.37;
    embers.forEach((p, idx) => {
      const ang = p.a + t * p.s;
      const px = cx + Math.cos(ang) * p.r * 1.25;
      const py = cy + Math.sin(ang) * p.r * 0.78;
      ctx.strokeStyle = 'rgba(255, 165, 60, 0.18)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = idx % 3 === 0 ? '#ff9e44' : '#ffd280';
      ctx.beginPath();
      ctx.arc(px, py, idx % 4 === 0 ? 3 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('CPU LOAD (1M)', cx - 32, cy - 12);
    ctx.fillStyle = '#50fa7b';
    ctx.fillText('GIT WORKING TREE: CLEAN', cx + 46, cy - 28);

    // Cyan Artifact Triangles
    artifacts.forEach(a => {
      const x = w * a.rx, y = h * a.ry;
      ctx.strokeStyle = a.col;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 5.5, y + 4.5);
      ctx.lineTo(x - 5.5, y + 4.5);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#bdf8ff';
      ctx.font = '9.5px monospace';
      ctx.fillText(a.label, x + 9, y + 3);
    });

    // Magenta MSP & Green Alstra Nodes
    mspNodes.forEach(m => {
      const x = w * m.rx, y = h * m.ry;
      ctx.fillStyle = m.col;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e6f7ff';
      ctx.font = '9.5px monospace';
      ctx.fillText(m.label, x + 7, y + 3);
    });

    // Causal Nexus Mini-Graph (right-lower quadrant)
    const nx = w * 0.75, ny = h * 0.56;
    const leaves = ['causal_nexus_graph', 'predictive_ledger', 'astra_msp_state', 'astra_wal_snapshot', 'cm_msp_tickets'];
    ctx.font = '9px monospace';
    leaves.forEach((lbl, i) => {
      const lx = nx + (i % 2) * 14, ly = ny + i * 11;
      ctx.strokeStyle = 'rgba(120, 210, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(nx - 12, ny + 18);
      ctx.lineTo(lx - 3, ly - 3);
      ctx.stroke();
      ctx.fillStyle = '#9be8ff';
      ctx.fillText(lbl, lx, ly);
    });

    requestAnimationFrame(draw);
  }
  draw();
})();
