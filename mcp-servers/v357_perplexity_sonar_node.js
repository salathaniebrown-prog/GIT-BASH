(function(){
  if (window.__ASTRA_V357__) return;
  window.__ASTRA_V357__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  const topics = Array.of('NF4-UVM 405B', 'L1 VCF KYPHO', 'ROS2 7-DOF IK', 'DSN KA-BAND');
  let tIdx = 0, sonarPulse = 0;

  const card = document.createElement('div');
  card.id = 'astra-v357-perplexity-card';
  card.style.cssText = 'position:fixed;top:636px;right:10px;width:196px;z-index:9995;background:rgba(6,16,28,0.94);border:1px solid #20b2aa99;border-radius:6px;padding:6px 8px;font-family:monospace;font-size:8.4px;color:#e0fbfc;box-shadow:0 0 14px rgba(32,178,170,0.24);';
  card.innerHTML = [
    LT+'div style="color:#2ec4b6;font-weight:bold;margin-bottom:2px;"'+GT+'PERPLEXITY SONAR // CITATIONS'+LT+'/div'+GT,
    LT+'div id="v357-mod" style="color:#50fa7b;"'+GT+'SONAR: READY // [NF4-UVM 405B]'+LT+'/div'+GT,
    LT+'div id="v357-ans" style="color:#cbf3f0;line-height:1.25;margin:2px 0;"'+GT+'NF4 block-quant + UVM sustains 405B'+LT+'/div'+GT,
    LT+'div id="v357-cit" style="color:#ffd280;font-size:7.8px;margin-bottom:4px;"'+GT+'SRC: arxiv.org/abs/2305.14314'+LT+'/div'+GT,
    LT+'div style="display:flex;gap:4px;"'+GT,
      LT+'button id="v357-nxt" style="flex:1;background:#2ec4b622;border:1px solid #2ec4b6;color:#9ef0ea;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'TOPIC+'+LT+'/button'+GT,
      LT+'button id="v357-qry" style="flex:1;background:#00f0ff22;border:1px solid #00f0ff;color:#7ef9ff;font-size:8px;padding:2px;border-radius:3px;cursor:pointer;"'+GT+'QUERY SONAR'+LT+'/button'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(card);

  async function runSonar() {
    sonarPulse = 1.0;
    const q = topics.at(tIdx);
    const d = await fetch('/api/v357/perplexity?q=' + encodeURIComponent(q)).then(r => r.json()).catch(() => null);
    if (!d) return;
    document.getElementById('v357-mod').textContent = d.mode + ' [' + d.sig + ']';
    document.getElementById('v357-ans').textContent = d.ans;
    document.getElementById('v357-cit').textContent = 'SRC: ' + d.cite;
  }

  document.getElementById('v357-nxt').onclick = () => {
    tIdx = (tIdx + 1) % topics.length;
    document.getElementById('v357-mod').textContent = 'TOPIC: ' + topics.at(tIdx);
    runSonar();
  };
  document.getElementById('v357-qry').onclick = runSonar;

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9989;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawSonar() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (sonarPulse > 0.01) {
      sonarPulse = Math.max(0, sonarPulse - 0.016);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      const rad = 32 + (1.0 - sonarPulse) * 165;
      ctx.strokeStyle = 'rgba(46, 196, 182, ' + (sonarPulse * 0.8).toFixed(2) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    requestAnimationFrame(drawSonar);
  }
  drawSonar();
  setTimeout(runSonar, 900);
})();