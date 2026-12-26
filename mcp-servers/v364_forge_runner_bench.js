(function(){
  if (window.__ASTRA_V364__) return;
  window.__ASTRA_V364__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let autoEvo = true, benchPulse = 0;

  const forgeCard = document.getElementById('astra-v363-forge-card');
  if (forgeCard) {
    const sub = document.createElement('div');
    sub.id = 'astra-v364-bench-box';
    sub.style.cssText = 'margin-top:4px;padding-top:4px;border-top:1px solid #ff79c655;';
    sub.innerHTML = [
      LT+'div id="v364-met" style="color:#50fa7b;font-size:7.8px;margin-bottom:3px;"'+GT+'BENCH: READY // EVO-SCORE: --'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;"'+GT,
        LT+'button id="v364-run" style="flex:1;background:#50fa7b22;border:1px solid #50fa7b;color:#50fa7b;font-size:7.6px;padding:2px;border-radius:3px;cursor:pointer;font-weight:bold;"'+GT+'RUN &amp; BENCH'+LT+'/button'+GT,
        LT+'button id="v364-evo" style="flex:1;background:#ffd28022;border:1px solid #ffd280;color:#ffd280;font-size:7.6px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'EVO: AUTO'+LT+'/button'+GT,
      LT+'/div'+GT
    ].join('');
    forgeCard.appendChild(sub);

    async function runBench() {
      benchPulse = 1.0;
      const d = await fetch('/api/v364/run_forged').then(r => r.json()).catch(() => null);
      if (!d || !d.ok) return;
      const m = document.getElementById('v364-met');
      if (m) m.textContent = 'EXEC ' + d.count + ' MODS @ ' + d.avg_us + 'us // EVO:' + d.evo_score;
      if (window.ASTRA_BUS) {
        window.ASTRA_BUS.evoScore = d.evo_score;
        window.ASTRA_BUS.benchAvgUs = d.avg_us;
      }
    }

    document.getElementById('v364-run').onclick = runBench;
    document.getElementById('v364-evo').onclick = () => {
      autoEvo = !autoEvo;
      document.getElementById('v364-evo').textContent = autoEvo ? 'EVO: AUTO' : 'EVO: HOLD';
    };

    setTimeout(runBench, 1400);
    setInterval(() => { if (autoEvo) runBench(); }, 6500);
  }

  // Hook /bench shortcut into v360 live command bar
  const inp360 = document.getElementById('v360-inp');
  const go360 = document.getElementById('v360-go');
  if (inp360 && go360) {
    const prev = go360.onclick;
    go360.onclick = () => {
      if (inp360.value.trim().toLowerCase() === '/bench') {
        inp360.value = '';
        const b = document.getElementById('v364-run');
        if (b) b.click();
        return;
      }
      if (prev) prev();
    };
  }

  // Dual-Ring Microsecond Benchmark Verification Wave
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9993;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawBench() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (benchPulse > 0.01) {
      benchPulse = Math.max(0, benchPulse - 0.018);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      const rad = 28 + (1.0 - benchPulse) * 135;
      ctx.strokeStyle = 'rgba(80, 250, 123, ' + (benchPulse * 0.8).toFixed(2) + ')';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    requestAnimationFrame(drawBench);
  }
  drawBench();
})();