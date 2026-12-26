(function(){
  if (window.__ASTRA_V374__) return;
  window.__ASTRA_V374__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  const modes = Array.of('SAT-TERRAIN', 'CODE-LATTICE', 'UNITREE-ARM');
  let mIdx = 0, retopoWave = 0;

  const card = document.createElement('div');
  card.id = 'astra-v374-meshy7-card';
  card.style.cssText = 'position:fixed;bottom:246px;left:10px;width:198px;z-index:9995;background:rgba(5,13,26,0.95);border:1px solid #ff9f1caa;border-radius:6px;padding:4px 7px;font-family:monospace;font-size:7.4px;color:#fff3e0;box-shadow:0 0 12px rgba(255,159,28,0.24);';
  card.innerHTML = [
    LT+'div style="display:flex;justify-content:space-between;color:#ffbe55;font-weight:bold;"'+GT,
      LT+'span'+GT+'MESHY-7 // RETOPO + 4K PBR'+LT+'/span'+GT,
      LT+'span id="v374-sig" style="color:#50fa7b;"'+GT+'QUAD:OK'+LT+'/span'+GT,
    LT+'/div'+GT,
    LT+'div id="v374-qds" style="color:#8be9fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"'+GT+'248.6K TRIS -&gt; 16.4K QUADS (4K)'+LT+'/div'+GT,
    LT+'div id="v374-msh" style="color:#ffd280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px;"'+GT+'SRC: SAT-TERRAIN // GSO_ISS.glb'+LT+'/div'+GT,
    LT+'div style="display:flex;gap:3px;"'+GT,
      LT+'button id="v374-src" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:7.1px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'SRC+'+LT+'/button'+GT,
      LT+'button id="v374-gen" style="flex:1;background:#ff9f1c28;border:1px solid #ff9f1c;color:#ffbe55;font-size:7.1px;padding:1px 4px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'GEN MESH + 4K'+LT+'/button'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(card);

  async function runMeshy(doGen) {
    if (doGen) retopoWave = 1.0;
    const src = modes.at(mIdx);
    const d = await fetch('/api/v374/meshy7?src=' + encodeURIComponent(src) + '&gen=' + (doGen ? '1' : '0'), { keepalive: true })
      .then(r => r.json()).catch(() => null);
    if (!d || !d.ok) return;
    document.getElementById('v374-sig').textContent = doGen ? ('SAVED:' + d.sig.slice(0, 6)) : d.sig.slice(0, 6);
    document.getElementById('v374-qds').textContent = Math.round(d.raw_tris/1000) + 'K TRIS -> ' + (d.quads/1000).toFixed(1) + 'K QUADS (4K)';
    document.getElementById('v374-msh').textContent = 'SRC: ' + d.src + ' // ' + d.mesh;
    if (window.ASTRA_BUS) window.ASTRA_BUS.meshy7 = d;
  }

  document.getElementById('v374-src').onclick = () => { mIdx = (mIdx + 1) % modes.length; runMeshy(false); };
  document.getElementById('v374-gen').onclick = () => runMeshy(true);
  setTimeout(() => runMeshy(false), 1100);

  // Lightweight Smart Quad-Retopology Lattice Pulse on Canvas (12 FPS cap)
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9981;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = Math.round(window.innerWidth * 0.75); cv.height = Math.round(window.innerHeight * 0.75); };
  window.addEventListener('resize', rs); rs();

  let lastT = 0;
  function drawRetopo(now) {
    requestAnimationFrame(drawRetopo);
    if (now - lastT < 82) return;
    lastT = now;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (retopoWave > 0.01) {
      retopoWave = Math.max(0, retopoWave - 0.025);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      const sz = 44 + (1.0 - retopoWave) * 95;
      ctx.strokeStyle = 'rgba(255, 190, 85, ' + (retopoWave * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 1.4;
      for (let g = -2; g <= 2; g++) {
        const off = (g / 2) * sz;
        ctx.beginPath(); ctx.moveTo(cx - sz, cy + off); ctx.lineTo(cx + sz, cy + off); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + off, cy - sz); ctx.lineTo(cx + off, cy + sz); ctx.stroke();
      }
    }
  }
  requestAnimationFrame(drawRetopo);
})();