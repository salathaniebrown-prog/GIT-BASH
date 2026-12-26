(function(){
  if (window.__ASTRA_V350__) return;
  window.__ASTRA_V350__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let overdrive = false, phase = 0;

  const box = document.createElement('div');
  box.id = 'astra-v350-nasa-card';
  box.style.cssText = 'position:fixed;top:245px;right:10px;width:196px;z-index:9991;background:rgba(6,14,26,0.88);border:1px solid #ffb34788;border-radius:6px;padding:6px 8px;font-family:monospace;font-size:9px;color:#e6f7ff;box-shadow:0 0 14px rgba(255,179,71,0.18);';
  box.innerHTML = [
    LT+'div style="color:#ffb347;font-weight:bold;margin-bottom:2px;"'+GT+'WAL REACTOR // NASA SPINE'+LT+'/div'+GT,
    LT+'div id="v350-hw" style="color:#50fa7b;"'+GT+'CPU: --MHz // GPU: --% // --C'+LT+'/div'+GT,
    LT+'div id="v350-wal" style="color:#00f0ff;"'+GT+'WAL CKPT: ACTIVE // --f'+LT+'/div'+GT,
    LT+'div id="v350-nasa" style="color:#ffd280;"'+GT+'NASA ISS: 36.07, -79.79'+LT+'/div'+GT,
    LT+'div id="v350-dsn" style="color:#9be8ff;font-size:8px;margin-bottom:4px;"'+GT+'DSN: DSS-24 GOLDSTONE // KA'+LT+'/div'+GT,
    LT+'button id="v350-ignite" style="width:100%;background:#ffb34722;border:1px solid #ffb347;color:#ffd280;font-size:8.5px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'IGNITE WAL + GPU REACTOR'+LT+'/button'+GT
  ].join('');
  document.body.appendChild(box);

  document.getElementById('v350-ignite').onclick = async () => {
    overdrive = !overdrive;
    const btn = document.getElementById('v350-ignite');
    btn.textContent = overdrive ? 'REACTOR OVERDRIVE: ON' : 'IGNITE WAL + GPU REACTOR';
    btn.style.background = overdrive ? '#ff4d9444' : '#ffb34722';
    await fetch('/api/v349/exec?op=wal_gpu_ignite').catch(() => {});
  };

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9983;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawSpine() {
    phase += overdrive ? 0.07 : 0.025;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width, h = cv.height, cx = w * 0.50;
    const topY = h * 0.22, botY = h * 0.78;
    const grad = ctx.createLinearGradient(cx, topY, cx, botY);
    grad.addColorStop(0, 'rgba(255,179,71,0.0)');
    grad.addColorStop(0.5, overdrive ? 'rgba(255,77,148,0.55)' : 'rgba(0,240,255,0.42)');
    grad.addColorStop(1, 'rgba(80,250,123,0.0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = overdrive ? 3.0 : 1.8;
    ctx.beginPath(); ctx.moveTo(cx, topY); ctx.lineTo(cx, botY); ctx.stroke();

    for (let i = 0; i < 14; i++) {
      const frac = ((i / 14) + phase * 0.12) % 1.0;
      const y = topY + frac * (botY - topY);
      const rad = 14 + Math.sin(frac * Math.PI) * (overdrive ? 36 : 22);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,240,255,0.35)' : 'rgba(255,179,71,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, y, rad, rad * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
    }
    requestAnimationFrame(drawSpine);
  }
  drawSpine();

  async function syncSpine() {
    const d = await fetch('/api/v350/spine').then(r => r.json()).catch(() => null);
    if (!d) return;
    document.getElementById('v350-hw').textContent = 'CPU: ' + (d.cpu_mhz || 2400) + 'MHz // GPU: ' + d.gpu_pct + '% // ' + (d.temp_c || 38.5) + 'C';
    document.getElementById('v350-wal').textContent = 'WAL CKPT: OK // ' + d.frames + 'f';
    if (d.nasa) {
      document.getElementById('v350-nasa').textContent = 'NASA ISS: ' + d.nasa.iss_lat + ', ' + d.nasa.iss_lon;
      document.getElementById('v350-dsn').textContent = d.nasa.dsn;
    }
  }
  syncSpine(); setInterval(syncSpine, 3000);
})();