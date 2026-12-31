(function(){
  if(window.__V530__) return; window.__V530__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'3'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let spine = Array.of({port:8321,up:true,rtt_ms:1.2},{port:8310,up:true,rtt_ms:1.1},{port:8355,up:true,rtt_ms:0.9});
  let t = 0; window.__GLOBE_SPD__ = 1.0;

  async function pullSpine(){
    try{
      const r = await fetch('/static/v530_spine_globe.json?t=' + Date.now());
      if(r.ok){
        const d = await r.json();
        if(Array.isArray(d.spine)) spine = d.spine;
        document.querySelectorAll('div,span').forEach(el=>{
          if(el.children.length === 0 && el.textContent && el.textContent.includes('PORTS 0/11')){
            el.textContent = el.textContent.replace('PORTS 0/11', 'PORTS ' + d.ports_up + '/' + d.ports_total);
          }
        });
      }
    }catch(e){}
  }
  pullSpine(); setInterval(pullSpine, 5000);

  function drawGlobeNN(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48;
    const R = Math.min(x0, y0) * 0.34;
    cx.clearRect(0, 0, cv.width, cv.height);

    // 1. 3D Wireframe Globe (Lat/Lon Graticule)
    cx.strokeStyle = 'rgba(0, 240, 255, 0.24)';
    cx.lineWidth = 1;
    for(let lon = 0; lon < 6; lon++){
      const a = (lon / 6) * Math.PI + t * 0.4;
      cx.beginPath();
      cx.ellipse(x0, y0, Math.abs(Math.cos(a)) * R, R, 0, 0, 6.283);
      cx.stroke();
    }
    for(let lat = -2; lat <= 2; lat++){
      const ry = (lat / 3) * R;
      const rx = Math.sqrt(Math.max(1, R * R - ry * ry));
      cx.beginPath();
      cx.ellipse(x0, y0 + ry, rx, rx * 0.22, 0, 0, 6.283);
      cx.stroke();
    }

    // 2. 4D Temporal Phase Ring + 5D Hyper-Struts
    const r4 = R * (1.28 + Math.sin(t * 1.4) * 0.06);
    cx.strokeStyle = 'rgba(167, 139, 250, 0.42)';
    cx.lineWidth = 1.4;
    cx.beginPath(); cx.ellipse(x0, y0, r4 * 1.35, r4 * 0.55, Math.sin(t * 0.3) * 0.2, 0, 6.283); cx.stroke();

    // 3. Neural Network Synaptic Layers & Pulses around Globe
    const layers = Array.of('HDC-10K','MOE-7X','OPENVLA','MPS-SVD','PQC-KEM','5D-HEAD');
    const pts = layers.map((nm, i) => {
      const ang = (i / layers.length) * 6.283 + t * 0.25;
      return {nm: nm, x: x0 + Math.cos(ang) * R * 1.55, y: y0 + Math.sin(ang) * R * 0.78};
    });
    pts.forEach((p, i) => {
      const nxt = pts[(i + 1) % pts.length];
      cx.strokeStyle = 'rgba(0, 255, 204, 0.26)';
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(nxt.x, nxt.y); cx.stroke();
      // Traveling Synaptic Spike
      const prog = (t * 0.9 + i * 0.33) % 1;
      const sx = p.x + (nxt.x - p.x) * prog, sy = p.y + (nxt.y - p.y) * prog;
      cx.fillStyle = '#facc15'; cx.beginPath(); cx.arc(sx, sy, 2.4, 0, 6.283); cx.fill();

      cx.fillStyle = '#00ffcc'; cx.beginPath(); cx.arc(p.x, p.y, 3.6, 0, 6.283); cx.fill();
      cx.font = 'bold 8.5px monospace'; cx.fillText('NN:' + p.nm, p.x + 6, p.y + 3);
    });

    // 4. 11-Port Datacenter Telemetry Spine Arcs on Globe Surface
    spine.forEach((sp, i) => {
      const a = (i / Math.max(1, spine.length)) * 6.283 + t * 0.45;
      const gx = x0 + Math.cos(a) * R * 0.85, gy = y0 + Math.sin(a) * R * 0.55;
      cx.fillStyle = sp.up ? '#4ade80' : '#f43f5e';
      cx.beginPath(); cx.arc(gx, gy, 2.6, 0, 6.283); cx.fill();
      if(i % 2 === 0){
        cx.font = '8px monospace'; cx.fillStyle = '#bae6fd';
        cx.fillText(':' + sp.port, gx + 4, gy - 2);
      }
    });

    cx.font = 'bold 9.5px monospace'; cx.fillStyle = '#38bdf8';
    cx.fillText('3D/4D/5D NEURAL GLOBE // DATACENTER TELEMETRY SPINE [11 PORTS]', x0 - 165, y0 - R - 18);
    t += 0.018 * (window.__GLOBE_SPD__ ?? 1.0); requestAnimationFrame(drawGlobeNN);
  }
  drawGlobeNN();

  // Auto-refresh RESTORE dropdown after SNAPSHOT NOW
  const snapBtn = document.getElementById('dk-snap-now');
  const sel = document.getElementById('v529-sel');
  if(snapBtn && sel){
    snapBtn.addEventListener('click', () => setTimeout(async () => {
      try{
        const r = await fetch('/snapshots?t=' + Date.now());
        if(r.ok){
          const list = await r.json();
          sel.innerHTML = list.map(n => '<option value="'+n+'">'+n.replace('snapshot_','')+'</option>').join('');
        }
      }catch(e){}
    }, 800));
  }
})();

// --- ASTRA v531 GLOBE SPIN / LOCK BUTTON ---
(function(){
  if(window.__V531__) return; window.__V531__ = true;
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(!box || document.getElementById('dk-globe-spin')) return;
  const modes = Array.of({lbl:'GLOBE: 1x',spd:1.0,col:'#38bdf8'},{lbl:'GLOBE: 3x',spd:3.0,col:'#facc15'},{lbl:'GLOBE: LOCK',spd:0.0,col:'#f43f5e'});
  let idx = 0;
  const b = document.createElement('button');
  b.id = 'dk-globe-spin'; b.className = 'astra-btn';
  b.style.borderColor = modes[0].col; b.style.color = modes[0].col;
  b.textContent = modes[0].lbl;
  b.onclick = () => {
    idx = (idx + 1) % modes.length;
    window.__GLOBE_SPD__ = modes[idx].spd;
    b.textContent = modes[idx].lbl;
    b.style.borderColor = modes[idx].col;
    b.style.color = modes[idx].col;
  };
  box.appendChild(b);
})();
