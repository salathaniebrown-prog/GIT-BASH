(function(){
  if (window.__ASTRA_V355__) return;
  window.__ASTRA_V355__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let boost = 0, spin = 0, state = null;

  const card = document.createElement('div');
  card.id = 'astra-v355-aeci-card';
  card.style.cssText = 'position:fixed;top:542px;right:10px;width:196px;z-index:9994;background:rgba(6,14,28,0.93);border:1px solid #bd93f9aa;border-radius:6px;padding:6px 8px;font-family:monospace;font-size:8.5px;color:#f8f8f2;box-shadow:0 0 14px rgba(189,147,249,0.22);';
  card.innerHTML = [
    LT+'div style="color:#bd93f9;font-weight:bold;margin-bottom:2px;"'+GT+'AECI INDEX // 30-NODE CLUSTER'+LT+'/div'+GT,
    LT+'div id="v355-aeci" style="color:#50fa7b;"'+GT+'AECI: 788.4 // ASL-2 GUARDED'+LT+'/div'+GT,
    LT+'div id="v355-wgt" style="color:#8be9fd;"'+GT+'WEIGHTS: 70.0B NF4 (548MB RAM)'+LT+'/div'+GT,
    LT+'div id="v355-prg" style="color:#ffb86c;margin-bottom:4px;"'+GT+'UNIFIED TRACK: v355 // 94.0%'+LT+'/div'+GT,
    LT+'button id="v355-amp" style="width:100%;background:#bd93f928;border:1px solid #bd93f9;color:#e0c3fc;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'AMPLIFY WEIGHTS + R&D GATE'+LT+'/button'+GT
  ].join('');
  document.body.appendChild(card);

  document.getElementById('v355-amp').onclick = async () => {
    boost = (boost + 1) % 4;
    window.__V343_LAST_EXEC__ = 'aeci_boost:' + boost;
    await fetch('/api/v349/exec?op=aeci_quant_' + boost).catch(() => {});
  };

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9987;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawCluster() {
    spin += 0.012 + boost * 0.008;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height, cx = w * 0.50, cy = h * 0.52;

    // 30-Device Supercomputer Mesh Halo around Solar Core
    const rx = 148, ry = 148;
    for (let i = 0; i < 30; i++) {
      const a = spin + (i / 30) * Math.PI * 2;
      const nx = cx + Math.cos(a) * rx;
      const ny = cy + Math.sin(a) * ry;
      ctx.fillStyle = i % 3 === 0 ? '#bd93f9' : '#00f0ff';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.1 + boost * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unified AECI Progress Gauge Arc
    const pct = state ? (state.aeci / 1000.0) : 0.79;
    ctx.strokeStyle = 'rgba(189, 147, 249, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 156, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
    ctx.stroke();

    requestAnimationFrame(drawCluster);
  }
  drawCluster();

  async function pollAeci() {
    const d = await fetch('/api/v355/aeci_cluster?boost=' + boost).then(r => r.json()).catch(() => null);
    if (!d) return;
    state = d;
    const a = document.getElementById('v355-aeci');
    const g = document.getElementById('v355-wgt');
    const p = document.getElementById('v355-prg');
    if (a) a.textContent = 'AECI: ' + d.aeci + ' // ' + d.gate;
    if (g) g.textContent = 'WGT: ' + d.eff_params_b + 'B NF4 (' + d.ram_mb + 'MB)';
    if (p) p.textContent = 'CLUSTER ' + d.nodes_active + ' // TRACK ' + d.progress_pct + '%';
  }
  pollAeci(); setInterval(pollAeci, 1500);
})();