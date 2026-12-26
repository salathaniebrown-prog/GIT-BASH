(function(){
  if (window.__ASTRA_V361__) return;
  window.__ASTRA_V361__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);
  let crisp = true, ringWave = 0;

  // 1. Smart HUD Anti-Collision Layout so all 11 layers sit with crisp breathing room
  function applyCrispLayout() {
    const c350 = document.getElementById('astra-v350-nasa-card');
    const c353 = document.getElementById('astra-v353-nav-card');
    const c354 = document.getElementById('astra-v354-ik-card');
    const c355 = document.getElementById('astra-v355-aeci-card');
    const c357 = document.getElementById('astra-v357-perplexity-card');
    const drw  = document.getElementById('astra-v359-drawer');
    const dck  = document.getElementById('astra-v345-temporal-dock');

    const cards = Array.of(c350, c353, c354, c355, c357);
    const tops = crisp ? Array.of(226, 308, 390, 472, 554) : Array.of(245, 345, 448, 542, 636);
    cards.forEach((el, i) => {
      if (!el) return;
      el.style.top = tops.at(i) + 'px';
      el.style.padding = crisp ? '4px 7px' : '6px 8px';
      el.style.fontSize = crisp ? '7.9px' : '8.5px';
    });
    if (dck) dck.style.bottom = '112px';
    if (drw) drw.style.bottom = '148px';
  }
  setTimeout(applyCrispLayout, 250);

  // 2. Top-Center Autonomous Mission Choreographer Pill (below v360 CMD bar)
  const pill = document.createElement('div');
  pill.id = 'astra-v361-choreo-bar';
  pill.style.cssText = 'position:fixed;top:134px;left:50%;transform:translateX(-50%);z-index:9996;width:92vw;max-width:450px;background:rgba(6,15,28,0.90);border:1px solid #bd93f988;border-radius:6px;padding:3px 7px;font-family:monospace;font-size:8px;color:#e6f9ff;display:flex;align-items:center;justify-content:space-between;gap:4px;';
  pill.innerHTML = [
    LT+'span id="v361-lbl" style="color:#e0c3fc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;"'+GT+'CHOREOGRAPHER: READY (11 LAYERS)'+LT+'/span'+GT,
    LT+'div style="display:flex;gap:3px;"'+GT,
      LT+'button class="v361-pb" data-pb="SURGICAL-IK" style="background:#50fa7b22;border:1px solid #50fa7b88;color:#50fa7b;font-size:7.5px;padding:1px 5px;border-radius:3px;cursor:pointer;"'+GT+'SURG-IK'+LT+'/button'+GT,
      LT+'button class="v361-pb" data-pb="SWARM-405B" style="background:#bd93f922;border:1px solid #bd93f988;color:#e0c3fc;font-size:7.5px;padding:1px 5px;border-radius:3px;cursor:pointer;"'+GT+'405B-ALL'+LT+'/button'+GT,
      LT+'button class="v361-pb" data-pb="DSN-ORBITAL" style="background:#00f0ff22;border:1px solid #00f0ff88;color:#7ef9ff;font-size:7.5px;padding:1px 5px;border-radius:3px;cursor:pointer;"'+GT+'DSN-SYNC'+LT+'/button'+GT,
      LT+'button id="v361-fit" style="background:#ffd28022;border:1px solid #ffd28088;color:#ffd280;font-size:7.5px;padding:1px 5px;border-radius:3px;cursor:pointer;"'+GT+'FIT:ON'+LT+'/button'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(pill);

  document.getElementById('v361-fit').onclick = () => {
    crisp = !crisp;
    document.getElementById('v361-fit').textContent = crisp ? 'FIT:ON' : 'FIT:STD';
    applyCrispLayout();
  };

  pill.querySelectorAll('.v361-pb').forEach(btn => {
    btn.onclick = async () => {
      const pb = btn.getAttribute('data-pb');
      ringWave = 1.0;
      const lbl = document.getElementById('v361-lbl');
      if (lbl) lbl.textContent = 'RUNNING ' + pb + ' ...';
      const d = await fetch('/api/v361/choreograph?pb=' + encodeURIComponent(pb)).then(r => r.json()).catch(() => null);
      if (d && d.ok && lbl) lbl.textContent = '[' + d.sig + '] ' + d.summary;
      if (pb === 'SURGICAL-IK') {
        if (document.getElementById('v353-bst')) document.getElementById('v353-bst').click();
        if (document.getElementById('v358-run')) document.getElementById('v358-run').click();
      } else if (pb === 'SWARM-405B') {
        if (document.getElementById('v355-amp')) document.getElementById('v355-amp').click();
        if (document.getElementById('v356-dsp')) document.getElementById('v356-dsp').click();
      } else {
        if (document.getElementById('v357-qry')) document.getElementById('v357-qry').click();
      }
    };
  });

  // 3. Synchronized Double-Helix Shockwave on Playbook Execution
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9991;';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rs = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  window.addEventListener('resize', rs); rs();

  function drawChoreo() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (ringWave > 0.01) {
      ringWave = Math.max(0, ringWave - 0.014);
      const cx = cv.width * 0.50, cy = cv.height * 0.52;
      Array.of(0, 28).forEach((off, idx) => {
        const rad = 25 + off + (1.0 - ringWave) * 160;
        ctx.strokeStyle = idx === 0 ? 'rgba(80,250,123,' + (ringWave * 0.75).toFixed(2) + ')' : 'rgba(189,147,249,' + (ringWave * 0.75).toFixed(2) + ')';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    requestAnimationFrame(drawChoreo);
  }
  drawChoreo();
})();