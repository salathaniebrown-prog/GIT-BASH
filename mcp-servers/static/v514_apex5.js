(function(){
  if(window.__V514__) return; window.__V514__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'3'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const worlds = Array.of(
    {n:'W1 // EARTH-GSO',r:0.22,sp:0.55,c:'#00ffcc'},
    {n:'W2 // KEPLER-452B',r:0.36,sp:-0.38,c:'#38bdf8'},
    {n:'W3 // OMNIVERSE-SIM',r:0.50,sp:0.28,c:'#facc15'},
    {n:'W4 // ASTRA-5D-CORE',r:0.64,sp:-0.21,c:'#a78bfa'},
    {n:'W5 // PQC-QUANTUM-NET',r:0.78,sp:0.15,c:'#4ade80'}
  );
  let t = 0;
  function loop(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width*0.5, y0 = cv.height*0.44, base = Math.min(x0,y0)*0.88;
    cx.clearRect(0,0,cv.width,cv.height);
    cx.font = 'bold 10px monospace'; cx.fillStyle = '#00ffcc';
    cx.fillText('APEX 5/5 WORLDS // ALL REALMS SYNCED [5/5]', x0 - 125, 22);
    worlds.forEach((w,i)=>{
      const rx = base*w.r, ry = rx*0.42, ang = t*w.sp + i*1.25;
      cx.beginPath(); cx.strokeStyle = w.c; cx.globalAlpha = 0.34; cx.lineWidth = 1.4;
      cx.ellipse(x0,y0,rx,ry,0,0,6.283); cx.stroke();
      const px = x0 + Math.cos(ang)*rx, py = y0 + Math.sin(ang)*ry;
      cx.globalAlpha = 0.95; cx.fillStyle = w.c;
      cx.beginPath(); cx.arc(px,py,4.5,0,6.283); cx.fill();
      cx.font = '9px monospace'; cx.fillText(w.n, px + 7, py + 3);
    });
    cx.globalAlpha = 1; t += 0.02; requestAnimationFrame(loop);
  }
  loop();
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-save-traj')){
    const sv = document.createElement('button'); sv.id='dk-save-traj'; sv.className='astra-btn'; sv.textContent='SAVE TRAJ';
    const ld = document.createElement('button'); ld.id='dk-load-traj'; ld.className='astra-btn'; ld.textContent='LOAD TRAJ';
    sv.onclick = () => { localStorage.setItem('astra_traj_v514', JSON.stringify(window.__ASTRA_TRAJ__ || Array.of({lx:0.7,az:0},{lx:0,az:0.9},{lx:0.7,az:0}))); sv.textContent='SAVED!'; setTimeout(()=>sv.textContent='SAVE TRAJ',1200); };
    ld.onclick = () => { const raw = localStorage.getItem('astra_traj_v514'); if(raw){ window.__ASTRA_TRAJ__ = JSON.parse(raw); ld.textContent='LOADED ('+window.__ASTRA_TRAJ__.length+')'; setTimeout(()=>ld.textContent='LOAD TRAJ',1400); } };
    box.appendChild(sv); box.appendChild(ld);
  }
})();
