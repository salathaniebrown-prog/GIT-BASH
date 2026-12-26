(function(){
  if (window.__ASTRA_V363__) return;
  window.__ASTRA_V363__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let bpIdx = 0, forgeWave = 0;

  const rail = document.getElementById('astra-v346-left-graft');
  if (rail) {
    const box = document.createElement('div');
    box.id = 'astra-v363-forge-card';
    box.style.cssText = 'border:1px solid #ff79c6aa;border-radius:6px;padding:5px 7px;background:rgba(7,12,26,0.95);margin-top:5px;font-family:monospace;font-size:8.1px;color:#f8f8f2;box-shadow:0 0 14px rgba(255,121,198,0.24);';
    box.innerHTML = [
      LT+'div style="color:#ff79c6;font-weight:bold;margin-bottom:2px;"'+GT+'SYSTEM-FORGE // TECH DISCOVERY'+LT+'/div'+GT,
      LT+'div id="v363-id" style="color:#50fa7b;"'+GT+'DISC: SPEC-IK-PREFETCH (+14.2 AECI)'+LT+'/div'+GT,
      LT+'div id="v363-dsc" style="color:#8be9fd;line-height:1.22;margin:2px 0;"'+GT+'Speculative 7-DoF Jacobian lookahead'+LT+'/div'+GT,
      LT+'div id="v363-cnt" style="color:#ffd280;font-size:7.7px;margin-bottom:4px;"'+GT+'FORGED SYSTEMS: 0 // BUS: LINKED'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;"'+GT,
        LT+'button id="v363-nxt" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:7.8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'DISCOVER+'+LT+'/button'+GT,
        LT+'button id="v363-bld" style="flex:1;background:#ff79c628;border:1px solid #ff79c6;color:#ff92d0;font-size:7.8px;padding:2px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'FORGE & MOUNT'+LT+'/button'+GT,
      LT+'/div'+GT
    ].join('');
    rail.appendChild(box);

    async function callForge(act) {
      if (act === 'build') forgeWave = 1.0;
      const d = await fetch('/api/v363/forge?act=' + act + '&idx=' + bpIdx).then(r => r.json()).catch(() => null);
      if (!d || !d.ok) return;
      document.getElementById('v363-id').textContent = (act === 'build' ? 'MOUNTED: ' : 'DISC: ') + d.bp.id + ' (' + d.bp.gain + ')';
      document.getElementById('v363-dsc').textContent = d.bp.desc;
      document.getElementById('v363-cnt').textContent = 'FORGED: ' + d.total_forged + ' SYS // SIG:' + d.sig;
      if (window.ASTRA_BUS) {
        window.ASTRA_BUS.forgedCount = d.total_forged;
        window.ASTRA_BUS.lastForged = d.bp.id;
      }
    }

    document.getElementById('v363-nxt').onclick = () => { bpIdx++; callForge('scan'); };
    document.getElementById('v363-bld').onclick = () => callForge('build');
    setTimeout(() => callForge('scan'), 1300);
  }

  // Hook /forge shortcut into v360 live command bar
  const inp360 = document.getElementById('v360-inp');
  const go360 = document.getElementById('v360-go');
  if (inp360 && go360) {
    const prev = go360.onclick;
    go360.onclick = () => {
      if (inp360.value.trim().toLowerCase() === '/forge') {
        inp360.value = '';
        const b = document.getElementById('v363-bld');
        if (b) b.click();
        return;
      }
      if (prev) prev();
    };
  }

  // Golden-Magenta Blueprint Synthesis Geometry on Canvas
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9992;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawForge() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (forgeWave > 0.01) {
      forgeWave = Math.max(0, forgeWave - 0.014);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      const rad = 36 + (1.0 - forgeWave) * 150;
      ctx.strokeStyle = 'rgba(255, 121, 198, ' + (forgeWave * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + forgeWave * 2.5;
        const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    requestAnimationFrame(drawForge);
  }
  drawForge();
})();