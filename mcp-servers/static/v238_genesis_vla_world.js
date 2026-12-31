(function () {
  const ID = 'astra-genesis-vla-v238';
  if (document.getElementById(ID)) document.getElementById(ID).remove();
  const st = { fps: 430000, modal: 'RGBD+LIDAR+LANG', tokens: 512, attn: 0.982, ctx: 'GRASP_AND_ALIGN_CORE', t: 0 };
  const presets = ['GRASP_AND_ALIGN_CORE', 'INSPECT_SOLAR_NODE', 'NAVIGATE_TRIAD_GRID'];
  let pIdx = 0;
  window.cycleGenesisPrompt = () => {
    pIdx = (pIdx + 1) % presets.length;
    st.ctx = presets[pIdx];
  };
  const hud = document.createElement('div');
  hud.id = ID;
  hud.style.cssText = 'position:fixed;bottom:34px;right:12px;width:270px;background:rgba(4,10,18,0.92);border:1px solid #00f0ff55;border-right:3px solid #a855f7;color:#e0f7ff;font-family:monospace;font-size:9px;padding:7px;z-index:9999;';
  document.body.appendChild(hud);
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:4;opacity:0.65;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const fit = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', fit); fit();
  function loop() {
    st.t += 0.05;
    const simStep = (st.fps + Math.round(Math.sin(st.t) * 4200)).toLocaleString();
    const score = (st.attn + Math.cos(st.t * 0.6) * 0.006).toFixed(3);
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#c084fc">GENESIS WORLD // VLA ENGINE [v238]</b><button onclick="window.cycleGenesisPrompt()" style="background:#a855f733;border:1px solid #c084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 4px;">NEXT CTX</button></div><div>GENESIS SIM: <span style="color:#00ffcc">${simStep} FPS</span> [MPM+FEM]</div><div>SENSORS: <span style="color:#a6ff00">${st.modal}</span></div><div>VLA TRANSFORMER: <span style="color:#c084fc">${st.tokens} TOK</span> // ATTN: <span style="color:#00ffcc">${score}</span></div><div>TEXT CTX: <span style="color:#ff9d00">"${st.ctx}"</span></div>`;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const cx = cv.width * 0.5, cy = cv.height * 0.48;
    for (let i = 0; i < 6; i++) {
      const a = st.t * 0.7 + (i * Math.PI / 3);
      const sx = cx + Math.cos(a) * 125, sy = cy + Math.sin(a) * 75;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(cx, cy);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(168,85,247,0.45)' : 'rgba(0,240,255,0.45)';
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#c084fc' : '#00ffcc';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
    requestAnimationFrame(loop);
  }
  loop();
})();
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:4;opacity:0.65;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const fit = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', fit); fit();
  function loop() {
    st.t += 0.05;
    const simStep = (st.fps + Math.round(Math.sin(st.t) * 4200)).toLocaleString();
    const score = (st.attn + Math.cos(st.t * 0.6) * 0.006).toFixed(3);
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#c084fc">GENESIS WORLD // VLA ENGINE [v238]</b><button onclick="window.cycleGenesisPrompt()" style="background:#a855f733;border:1px solid #c084fc;color:#e9d5ff;font-family:monospace;font-size:8px;padding:1px 4px;">NEXT CTX</button></div><div>GENESIS SIM: <span style="color:#00ffcc">${simStep} FPS</span> [MPM+FEM]</div><div>SENSORS: <span style="color:#a6ff00">${st.modal}</span></div><div>VLA TRANSFORMER: <span style="color:#c084fc">${st.tokens} TOK</span> // ATTN: <span style="color:#00ffcc">${score}</span></div><div>TEXT CTX: <span style="color:#ff9d00">"${st.ctx}"</span></div>`;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const cx = cv.width * 0.5, cy = cv.height * 0.48;
    for (let i = 0; i < 6; i++) {
      const a = st.t * 0.7 + (i * Math.PI / 3);
      const sx = cx + Math.cos(a) * 125, sy = cy + Math.sin(a) * 75;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(cx, cy);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(168,85,247,0.45)' : 'rgba(0,240,255,0.45)';
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#c084fc' : '#00ffcc';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
    requestAnimationFrame(loop);
  }
  loop();
})();
