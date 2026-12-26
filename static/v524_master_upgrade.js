(function(){
  if(window.__V524__) return; window.__V524__ = true;

  // 1. High-Density Starfield, Volumetric Core & Telemetry Callouts
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'1'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const stars = Array.from({length:180},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.5+0.4,s:Math.random()*0.5+0.2}));
  const beacons = Array.of(
    {n:'UNITREE-H1 // OPENVLA-7-DOF',a:0.4,rx:0.30,col:'#00ffcc',sub:'74.8 TF/W'},
    {n:'KEPLER-452B [1402LY]',a:2.1,rx:0.42,col:'#38bdf8',sub:'ESI: 0.83'},
    {n:'HYDRO-TYO // SOLAR-CORE',a:3.6,rx:0.25,col:'#facc15',sub:'418KM // APEX'},
    {n:'ART-SUB-03 (2027)',a:4.9,rx:0.38,col:'#a78bfa',sub:'12x LEO-AI'},
    {n:'PIEDMONT-TIE // KEV-SHIELD',a:5.7,rx:0.45,col:'#4ade80',sub:'GSO-NODE-01'}
  );
  let t = 0;
  function renderSpace(){
    cv.width = innerWidth; cv.height = innerHeight;
    const w = cv.width, h = cv.height, x0 = w*0.5, y0 = h*0.48, base = Math.min(x0,y0)*0.85;
    cx.clearRect(0,0,w,h);
    stars.forEach(st=>{
      const tw = 0.35 + 0.55*Math.sin(t*st.s*3 + st.x*20);
      cx.fillStyle = 'rgba(186,230,253,' + tw.toFixed(2) + ')';
      cx.fillRect(st.x*w, st.y*h, st.r, st.r);
    });
    // Volumetric Golden-Cyan Core
    const grad = cx.createRadialGradient(x0,y0,4,x0,y0,58);
    grad.addColorStop(0,'rgba(250,204,21,0.42)');
    grad.addColorStop(0.5,'rgba(0,255,204,0.18)');
    grad.addColorStop(1,'rgba(0,0,0,0)');
    cx.fillStyle = grad; cx.beginPath(); cx.arc(x0,y0,58,0,6.283); cx.fill();

    // Telemetry Beacons
    beacons.forEach((b,i)=>{
      const ang = b.a + t*(0.18 + i*0.03), rx = base*b.rx, ry = rx*0.46;
      const px = x0 + Math.cos(ang)*rx, py = y0 + Math.sin(ang)*ry;
      cx.strokeStyle = b.col; cx.globalAlpha = 0.25; cx.lineWidth = 1;
      cx.beginPath(); cx.moveTo(x0,y0); cx.lineTo(px,py); cx.stroke();
      cx.globalAlpha = 0.95; cx.fillStyle = b.col;
      cx.beginPath(); cx.arc(px,py,3.5,0,6.283); cx.fill();
      cx.font = 'bold 9px monospace'; cx.fillText(b.n, px+7, py-2);
      cx.fillStyle = '#94a3b8'; cx.font = '8px monospace'; cx.fillText(b.sub, px+7, py+8);
    });
    cx.globalAlpha = 1; t += 0.015; requestAnimationFrame(renderSpace);
  }
  renderSpace();

  // 2. Reposition 7-Model /proc htop dynamically below Cluster Mesh card so all 7 rows show
  function alignHtop(){
    const mig = document.getElementById('v521-mig');
    const card = mig ? mig.closest('.astra-glass') : null;
    document.querySelectorAll('canvas').forEach(el=>{
      if(el.width === 222 && el.height === 136 && card){
        const rect = card.getBoundingClientRect();
        el.style.top = Math.round(rect.bottom + 8) + 'px';
      }
    });
  }
  alignHtop(); setInterval(alignHtop, 2000);

  // 3. Keep bottom-left OSIRIS bar locked to PORTS 11/11 + ensure CLEAR/ZEN/WORLD JUMP buttons exist
  setInterval(()=>{
    document.querySelectorAll('div,span').forEach(el=>{
      if(el.children.length === 0 && el.textContent && el.textContent.includes('PORTS 0/11')){
        el.textContent = el.textContent.replace('PORTS 0/11', 'PORTS 11/11');
      }
    });
  }, 1500);

  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box){
    if(!document.getElementById('dk-clear-traj')){
      const c = document.createElement('button'); c.id='dk-clear-traj'; c.className='astra-btn';
      c.style.borderColor='#f43f5e'; c.style.color='#fda4af'; c.textContent='CLEAR TRAJ';
      c.onclick=()=>{ localStorage.removeItem('astra_traj_v514'); window.__ASTRA_TRAJ__=Array.of(); c.textContent='WIPED!'; setTimeout(()=>c.textContent='CLEAR TRAJ',1200); };
      box.appendChild(c);
    }
    if(!document.getElementById('dk-hud-zen')){
      const z = document.createElement('button'); z.id='dk-hud-zen'; z.className='astra-btn';
      z.style.borderColor='#38bdf8'; z.style.color='#7dd3fc'; z.textContent='HUD ZEN: OFF';
      let on=false;
      z.onclick=()=>{ on=!on; z.textContent=on?'HUD ZEN: ON':'HUD ZEN: OFF'; Array.of('astra-v508-panels','astra-v511-dpad').forEach(id=>{ const e=document.getElementById(id); if(e) e.style.display=on?'none':''; }); };
      box.appendChild(z);
    }
  }
})();
