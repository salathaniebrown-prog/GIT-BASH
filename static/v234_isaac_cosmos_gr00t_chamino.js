(function () {
  const ID = 'astra-isaac-cosmos-v234';
  if (document.getElementById(ID)) document.getElementById(ID).remove();
  const st = { envs: 4096, tok: 1840, task: 'PICK_PLACE', pts: 2.40, force: 42.8, link: false, shader: 'TITANIUM_PBR', t: 0 };
  const tasks = {
    PICK_PLACE:   { label: 'PICK & PLACE', mult: 1.00, off: 0,    col: '#00ffcc' },
    INSPECT_WELD: { label: 'INSPECT WELD', mult: 1.38, off: 240,  col: '#ff9d00' },
    PATROL:       { label: 'AUTO PATROL',  mult: 0.72, off: -180, col: '#a6ff00' }
  };
  window.setAstraGrootTask = (k) => { if (tasks[k]) st.task = k; };
  window.setAstraMaterialShader = (m) => {
    st.shader = m;
    const gl = document.querySelector('canvas');
    if (gl) gl.style.filter = m === 'TITANIUM_PBR' ? 'contrast(1.12) brightness(1.06)' : m === 'CARBON_FIBER' ? 'contrast(1.25) brightness(0.92)' : 'hue-rotate(45deg) contrast(1.3)';
  };
  window.captureAstraSnapshot = () => {
    const c = document.querySelector('canvas');
    if (!c) return;
    const a = document.createElement('a');
    a.download = `astra_v237_${Date.now()}.png`;
    a.href = c.toDataURL('image/png');
    a.click();
  };
  setInterval(async () => {
    try {
      const r = await fetch('/api/cockpit_bundle', { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      st.link = true;
      const kp = parseFloat(d?.solar?.kp ?? d?.kp ?? 3.67);
      st.force = +(38.0 + kp * 2.1).toFixed(1);
      st.pts = +(2.10 + kp * 0.08).toFixed(2);
    } catch (_) { st.link = false; }
  }, 2500);
  const hud = document.createElement('div');
  hud.id = ID;
  hud.style.cssText = 'position:fixed;top:54px;left:50%;transform:translateX(-50%);width:340px;background:rgba(4,11,20,0.92);border:1px solid #76b90088;border-top:2px solid #76b900;color:#d8f8ff;font-family:monospace;font-size:9.5px;padding:7px 9px;z-index:9999;';
  document.body.appendChild(hud);
  const fx = document.createElement('canvas');
  fx.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3;mix-blend-mode:screen;opacity:0.72;';
  document.body.appendChild(fx);
  const ctx = fx.getContext('2d');
  const resize = () => { fx.width = window.innerWidth; fx.height = window.innerHeight; };
  window.addEventListener('resize', resize); resize();
  const btn = (fn, arg, txt, on, c = '#a6ff00') => `<button onclick="${fn}('${arg}')" style="background:${on ? c + '28' : '#081524'};border:1px solid ${on ? c : '#00f0ff33'};color:${on ? c : '#7aa8b8'};font-family:monospace;font-size:8px;padding:2px 5px;cursor:pointer;">${txt}</button>`;
  function loop() {
    st.t += 0.04;
    const p = tasks[st.task], f = +((st.force * p.mult) + Math.cos(st.t * 1.4) * 1.6).toFixed(1);
    hud.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:3px;"><b style="color:#76b900">ISAAC × COSMOS × GR00T [v237]</b><button onclick="window.captureAstraSnapshot()" style="background:#00f0ff22;border:1px solid #00f0ff;color:#00f0ff;font-family:monospace;font-size:8px;padding:1px 5px;">SNAP</button></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;"><div>ISAAC: <span style="color:#a6ff00">${st.envs} GPU</span></div><div>COSMOS: <span style="color:#00ffcc">${st.tok + p.off} tok/s</span></div><div>TASK: <span style="color:${p.col}">${p.label}</span></div><div>CHAMINO: <span style="color:#00ffcc">1200Hz (${f}N)</span></div><div>HEXAGON: <span style="color:#a6ff00">${st.pts} Mpts/s</span></div><div>LINK: <span style="color:${st.link ? '#a6ff00' : '#ffaa00'}">${st.link ? 'LIVE' : 'LOCAL'}</span></div></div><div style="border-top:1px solid #00f0ff33;margin-top:4px;padding-top:4px;display:flex;justify-content:space-between;"><span>TASK:</span><div>${btn('window.setAstraGrootTask','PICK_PLACE','PICK',st.task==='PICK_PLACE','#00ffcc')} ${btn('window.setAstraGrootTask','INSPECT_WELD','WELD',st.task==='INSPECT_WELD','#ff9d00')} ${btn('window.setAstraGrootTask','PATROL','PATROL',st.task==='PATROL','#a6ff00')}</div></div><div style="margin-top:3px;display:flex;justify-content:space-between;"><span>SHADER:</span><div>${btn('window.setAstraMaterialShader','TITANIUM_PBR','TITANIUM',st.shader==='TITANIUM_PBR')} ${btn('window.setAstraMaterialShader','CARBON_FIBER','CARBON',st.shader==='CARBON_FIBER')} ${btn('window.setAstraMaterialShader','LIDAR_MESH','LIDAR',st.shader==='LIDAR_MESH')}</div></div>`;
    ctx.clearRect(0, 0, fx.width, fx.height);
    const cx = fx.width * 0.5, cy = fx.height * 0.56, sc = f / 42.8;
    ctx.beginPath(); ctx.ellipse(cx, cy + 78, 82 * sc, 23 * sc, 0, 0, Math.PI * 2);
    ctx.strokeStyle = p.col + '88'; ctx.lineWidth = 1.6; ctx.stroke();
    requestAnimationFrame(loop);
  }
  window.setAstraMaterialShader('TITANIUM_PBR'); loop();
})();
