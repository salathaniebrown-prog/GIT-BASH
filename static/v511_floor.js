(function(){
  if(window.__V511__) return; window.__V511__ = true;
  const c = document.createElement('canvas');
  Object.assign(c.style, {position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'2'});
  document.body.prepend(c);
  const x = c.getContext('2d'), pose = {x:0,y:0,a:-1.57,lx:0,az:0}, tr = Array.of({x:0,y:0});
  const pr = (wx,wy,cx,cy,s) => ({sx:cx+(wx*s)/(1+wy*0.002), sy:cy+(wy*s*0.52)/(1+wy*0.002)});
  function draw(){
    c.width = innerWidth; c.height = innerHeight;
    const cx = c.width*0.5, cy = c.height*0.64, s = Math.min(cx,cy)*0.0048;
    x.clearRect(0,0,c.width,c.height);
    if(pose.lx || pose.az){
      pose.a -= pose.az*0.03; pose.x = Math.max(-160,Math.min(160,pose.x+Math.cos(pose.a)*pose.lx*2.4));
      pose.y = Math.max(-120,Math.min(120,pose.y+Math.sin(pose.a)*pose.lx*2.4));
      if(Math.hypot(pose.x-tr[tr.length-1].x, pose.y-tr[tr.length-1].y) > 2){ tr.push({x:pose.x,y:pose.y}); if(tr.length>60) tr.shift(); }
    }
    x.strokeStyle = 'rgba(0,240,255,0.14)';
    for(let g=-160;g<=160;g+=40){ const p1=pr(g,-120,cx,cy,s),p2=pr(g,120,cx,cy,s); x.beginPath();x.moveTo(p1.sx,p1.sy);x.lineTo(p2.sx,p2.sy);x.stroke(); }
    for(let i=1;i<tr.length;i++){ const a=pr(tr[i-1].x,tr[i-1].y,cx,cy,s),b=pr(tr[i].x,tr[i].y,cx,cy,s); x.strokeStyle='#00ffcc';x.lineWidth=2;x.beginPath();x.moveTo(a.sx,a.sy);x.lineTo(b.sx,b.sy);x.stroke(); }
    const cur=pr(pose.x,pose.y,cx,cy,s), tip=pr(pose.x+Math.cos(pose.a)*(pose.lx?55:24),pose.y+Math.sin(pose.a)*(pose.lx?55:24),cx,cy,s);
    x.strokeStyle='#facc15';x.lineWidth=2.5;x.beginPath();x.moveTo(cur.sx,cur.sy);x.lineTo(tip.sx,tip.sy);x.stroke();
    x.fillStyle='#00ffcc';x.beginPath();x.arc(cur.sx,cur.sy,4.5,0,6.28);x.fill();
    requestAnimationFrame(draw);
  }
  draw();
  let tm = null;
  const tx = (lx,az) => { pose.lx=lx; pose.az=az; fetch('http://localhost:8310/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'ros2.publish_twist',params:{linear:{x:lx,y:0,z:0},angular:{x:0,y:0,z:az}}})}).catch(()=>{}); };
  const pad = document.getElementById('astra-v510-dpad');
  if(pad) pad.querySelectorAll('button').forEach(b => {
    const lx=parseFloat(b.dataset.lx||0), az=parseFloat(b.dataset.az||0);
    b.onpointerdown = e => { e.preventDefault(); if(!lx&&!az) tr.length=1; clearInterval(tm); tx(lx,az); if(lx||az) tm=setInterval(()=>tx(lx,az),100); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => { clearInterval(tm); tx(0,0); };
  });
})();
