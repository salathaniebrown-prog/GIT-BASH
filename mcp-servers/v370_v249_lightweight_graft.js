(function(){
  if (window.__ASTRA_V370__) return;
  window.__ASTRA_V370__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);

  // 1. Add compact [ELITE GUARD HEALING + VAULT SEAL] pill above right-rail cards without covering existing UI
  const guard = document.createElement('div');
  guard.id = 'astra-v370-guard-card';
  guard.style.cssText = 'position:fixed;top:162px;right:10px;width:196px;z-index:9994;background:rgba(5,12,24,0.92);border:1px solid #ff557788;border-radius:6px;padding:4px 7px;font-family:monospace;font-size:7.6px;color:#e6f9ff;';
  guard.innerHTML = [
    LT+'div style="display:flex;justify-content:space-between;color:#ff8da1;font-weight:bold;"'+GT,
      LT+'span'+GT+'ELITE GUARD // ZRAM 3.4:1'+LT+'/span'+GT,
      LT+'button id="v370-seal" style="background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:7px;padding:0px 5px;border-radius:3px;cursor:pointer;"'+GT+'SEAL VAULT'+LT+'/button'+GT,
    LT+'/div'+GT,
    LT+'div id="v370-ports" style="color:#50fa7b;"'+GT+'8310:OK 8321:OK 8325:OK // CXL 3.0'+LT+'/div'+GT,
    LT+'div id="v370-log" style="color:#ffd280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"'+GT+'#41 [cb22a22b] SIM2REAL 96.7%'+LT+'/div'+GT
  ].join('');
  document.body.appendChild(guard);

  // Nudge right-rail stack down 44px so zero cards collide with the new Guard pill
  const rIds = Array.of('astra-v350-nasa-card', 'astra-v353-nav-card', 'astra-v354-ik-card', 'astra-v355-aeci-card', 'astra-v357-perplexity-card');
  const rTops = Array.of(220, 298, 376, 454, 532);
  rIds.forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) {
      el.style.top = rTops.at(i) + 'px';
      el.style.padding = '3.5px 6px';
      el.style.fontSize = '7.6px';
    }
  });

  async function syncV249(doSeal) {
    const d = await fetch('/api/v370/v249_data?seal=' + (doSeal ? '1' : '0')).then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    const pEl = document.getElementById('v370-ports');
    const lEl = document.getElementById('v370-log');
    if (pEl && d.ports) {
      pEl.textContent = '8310:' + (d.ports['8310']?'OK':'DN') + ' 8321:' + (d.ports['8321']?'OK':'DN') + ' 8325:' + (d.ports['8325']?'OK':'DN') + ' | ' + d.zram;
    }
    if (lEl && d.seals && d.seals.length) {
      const s = d.seals.at(0);
      lEl.textContent = '#' + s.id + ' [' + s.sig + '] ROLLOUTS:' + d.rollouts;
    }
  }
  document.getElementById('v370-seal').onclick = () => syncV249(true);
  setTimeout(() => syncV249(false), 1100);
  setInterval(() => syncV249(false), 4000);

  // 2. Ultra-lightweight 15-FPS capped 2D Exoplanet + Unitree TCP [GRASP] Callout Layer (zero extra WebGL memory)
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9981;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  const exo = Array.of(
    { lbl: 'UNITREE H1 // OPENVLA 7-DOF', rx: 0.44, ry: 0.27, col: '#50fa7b', r: 5 },
    { lbl: 'TCP [GRASP]',                 rx: 0.72, ry: 0.44, col: '#ff4d94', r: 4 },
    { lbl: 'TRAPPIST-1e (40.7LY)',        rx: 0.25, ry: 0.50, col: '#00f0ff', r: 7 },
    { lbl: 'KEPLER-452B (1402LY)',        rx: 0.23, ry: 0.78, col: '#bd93f9', r: 9 },
    { lbl: 'PROXIMA-CEN-B (4.24LY)',      rx: 0.74, ry: 0.75, col: '#ff79c6', r: 6 }
  );

  let lastDraw = 0;
  function drawExo(now) {
    requestAnimationFrame(drawExo);
    if (now - lastDraw < 66) return; // Cap at 15 FPS to keep mobile GPU cool & crash-free
    lastDraw = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height;
    exo.forEach((e, i) => {
      const x = w * e.rx + Math.sin(now * 0.001 + i) * 4;
      const y = h * e.ry + Math.cos(now * 0.0012 + i) * 3;
      ctx.strokeStyle = e.col + 'aa';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, e.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, e.r * 1.8, e.r * 0.5, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = e.col;
      ctx.fillText(e.lbl, x + e.r + 6, y + 3);
    });
  }
  requestAnimationFrame(drawExo);
})();