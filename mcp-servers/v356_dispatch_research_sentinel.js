(function(){
  if (window.__ASTRA_V356__) return;
  window.__ASTRA_V356__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let pulseWave = 0;

  const rail = document.getElementById('astra-v346-left-graft');
  if (rail) {
    const box = document.createElement('div');
    box.id = 'astra-v356-dispatch-card';
    box.style.cssText = 'border:1px solid #ffd28088;border-radius:6px;padding:5px 7px;background:rgba(6,14,28,0.92);margin-top:5px;font-family:monospace;font-size:8.4px;color:#e6f9ff;';
    box.innerHTML = [
      LT+'div style="color:#ffd280;font-weight:bold;margin-bottom:2px;"'+GT+'DISPATCH // RESEARCH SYNTHESIS'+LT+'/div'+GT,
      LT+'div id="v356-shd" style="color:#50fa7b;"'+GT+'SHARDS: 30/30 // HEAL: GUARDED'+LT+'/div'+GT,
      LT+'div id="v356-tak" style="color:#8be9fd;line-height:1.25;margin:2px 0 4px 0;"'+GT+'R&D-01: NF4-UVM paged KV-cache active'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:4px;"'+GT,
        LT+'button id="v356-dsp" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'DISPATCH 30N'+LT+'/button'+GT,
        LT+'button id="v356-exp" style="flex:1;background:#ffd28022;border:1px solid #ffd280;color:#ffd280;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'EXPORT CKPT'+LT+'/button'+GT,
      LT+'/div'+GT
    ].join('');
    rail.appendChild(box);

    document.getElementById('v356-dsp').onclick = async () => {
      pulseWave = 1.0;
      const d = await fetch('/api/v356/dispatch_research?export=0').then(r => r.json()).catch(() => null);
      const s = document.getElementById('v356-shd');
      if (s && d) s.textContent = 'DISPATCH OK // SIG:' + d.ckpt_sig;
    };
    document.getElementById('v356-exp').onclick = async () => {
      pulseWave = 1.0;
      const d = await fetch('/api/v356/dispatch_research?export=1').then(r => r.json()).catch(() => null);
      const s = document.getElementById('v356-shd');
      if (s && d) s.textContent = 'CKPT SAVED // SIG:' + d.ckpt_sig;
    };
  }

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9988;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawDispatch() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (pulseWave > 0.01) {
      pulseWave = Math.max(0, pulseWave - 0.018);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      const rad = 40 + (1.0 - pulseWave) * 145;
      ctx.strokeStyle = 'rgba(255, 210, 128, ' + (pulseWave * 0.75).toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    requestAnimationFrame(drawDispatch);
  }
  drawDispatch();

  async function syncResearch() {
    const d = await fetch('/api/v356/dispatch_research?export=0').then(r => r.json()).catch(() => null);
    if (!d) return;
    const t = document.getElementById('v356-tak');
    if (t) t.textContent = d.take;
  }
  syncResearch(); setInterval(syncResearch, 3500);
})();