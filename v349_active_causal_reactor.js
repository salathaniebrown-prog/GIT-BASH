(function(){
  if (window.__ASTRA_V349__) return;
  window.__ASTRA_V349__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  const dock = document.getElementById('astra-v345-temporal-dock');
  if (dock) dock.style.bottom = '118px';
  let orbitOn = true, beamsOn = true, burst = 0;

  const rail = document.getElementById('astra-v346-left-graft');
  if (rail) {
    const box = document.createElement('div');
    box.style.cssText = 'border:1px solid #00f0ff66;border-radius:6px;padding:5px 7px;background:rgba(5,14,26,0.88);margin-top:5px;';
    box.innerHTML = [
      LT+'div style="color:#50fa7b;font-weight:bold;font-size:8.5px;"'+GT+'v349 LIVE CAUSAL REACTOR'+LT+'/div'+GT,
      LT+'div id="v349-kl" style="color:#cfefff;"'+GT+'CPU: -- // MEM: --%'+LT+'/div'+GT,
      LT+'div id="v349-pl" style="color:#8be9fd;"'+GT+'8310:-- 8321:-- 8325:--'+LT+'/div'+GT,
      LT+'div id="v349-wl" style="color:#ffd280;"'+GT+'WAL: -- // GIT: --'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;margin-top:4px;"'+GT,
        LT+'button id="v349-ob" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:8px;padding:2px;border-radius:3px;"'+GT+'ORBIT: ON'+LT+'/button'+GT,
        LT+'button id="v349-bb" style="flex:1;background:#ff4d9422;border:1px solid #ff4d94;color:#ff9ec7;font-size:8px;padding:2px;border-radius:3px;"'+GT+'BEAMS: ON'+LT+'/button'+GT,
      LT+'/div'+GT
    ].join('');
    rail.appendChild(box);
    const runOp = async (op, lbl) => {
      const r = await fetch('/api/v349/exec?op=' + encodeURIComponent(op)).then(x => x.json()).catch(() => null);
      const out = document.getElementById('v348-action-readout');
      if (out && r) { out.style.color = '#50fa7b'; out.textContent = lbl + ' [' + r.sig + ']'; }
      burst = 1.0;
    };
    const b1 = document.getElementById('v346-shed'), b2 = document.getElementById('v346-coins'), b3 = document.getElementById('v346-lock');
    if (b1) b1.onclick = () => runOp('shed_ram', 'RAM GC + WAL');
    if (b2) b2.onclick = () => runOp('verify_coins', 'VAULT SHA256');
    if (b3) b3.onclick = () => runOp('guard_lock', 'GUARD LOCK');
  }

  setTimeout(() => {
    const ob = document.getElementById('v349-ob'), bb = document.getElementById('v349-bb');
    if (ob) ob.onclick = () => { orbitOn = !orbitOn; ob.textContent = orbitOn ? 'ORBIT: ON' : 'ORBIT: HOLD'; };
    if (bb) bb.onclick = () => { beamsOn = !beamsOn; bb.textContent = beamsOn ? 'BEAMS: ON' : 'BEAMS: OFF'; };
  }, 50);

  const fx = document.createElement('canvas');
  fx.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9982;';
  document.body.appendChild(fx);
  const ctx = fx.getContext('2d');
  const rs = () => { fx.width = window.innerWidth; fx.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  const pts = Array.of(
    { rx: 0.77, ry: 0.36, col: '#00f0ff', ph: 0.2 },
    { rx: 0.88, ry: 0.44, col: '#50fa7b', ph: 1.4 },
    { rx: 0.34, ry: 0.70, col: '#00f0ff', ph: 2.7 },
    { rx: 0.47, ry: 0.73, col: '#ffb347', ph: 3.9 },
    { rx: 0.65, ry: 0.38, col: '#ff4d94', ph: 4.8 },
    { rx: 0.76, ry: 0.48, col: '#ff4d94', ph: 5.5 },
    { rx: 0.37, ry: 0.61, col: '#50fa7b', ph: 6.1 }
  );

  let tk = 0;
  function loop() {
    tk += 0.025 + burst * 0.08;
    burst = Math.max(0, burst - 0.015);
    ctx.clearRect(0, 0, fx.width, fx.height);
    const w = fx.width, h = fx.height, cx = w * 0.50, cy = h * 0.53;
    pts.forEach((a, i) => {
      const nx = w * a.rx + (orbitOn ? Math.cos(tk + a.ph) * 9 : 0);
      const ny = h * a.ry + (orbitOn ? Math.sin(tk * 1.3 + a.ph) * 6 : 0);
      ctx.strokeStyle = a.col + '55';
      ctx.beginPath(); ctx.arc(nx, ny, 6 + ((tk * 12 + i * 5) % 14), 0, Math.PI * 2); ctx.stroke();
      if (beamsOn) {
        const mx = (cx + nx) * 0.5 + (i % 2 === 0 ? 22 : -22), my = (cy + ny) * 0.5 - 18;
        ctx.strokeStyle = a.col + (burst > 0.1 ? '88' : '33');
        ctx.lineWidth = burst > 0.1 ? 1.8 : 1.0;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(mx, my, nx, ny); ctx.stroke();
        const u = (tk * 0.45 + i * 0.17) % 1.0, iv = 1 - u;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(iv*iv*cx + 2*iv*u*mx + u*u*nx, iv*iv*cy + 2*iv*u*my + u*u*ny, 2.2 + burst * 1.8, 0, Math.PI * 2); ctx.fill();
      }
    });
    requestAnimationFrame(loop);
  }
  loop();

  async function poll() {
    const d = await fetch('/api/v349/telemetry').then(r => r.json()).catch(() => null);
    if (!d) return;
    const kl = document.getElementById('v349-kl'), pl = document.getElementById('v349-pl'), wl = document.getElementById('v349-wl');
    if (kl) kl.textContent = 'CPU: ' + d.load1 + ' // MEM: ' + d.mem_pct + '%';
    if (pl && d.ports) pl.textContent = '8310:' + (d.ports['8310']?.up?'OK':'DN') + ' 8321:' + (d.ports['8321']?.up?'OK':'DN') + ' 8325:' + (d.ports['8325']?.up?d.ports['8325'].ms+'ms':'DN');
    if (wl) wl.textContent = 'WAL: ' + d.frames + 'f // GIT: ' + d.git_state;
  }
  poll(); setInterval(poll, 2500);
})();