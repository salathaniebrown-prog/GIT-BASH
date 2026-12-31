(function(){
  if(window.__V535__) return; window.__V535__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'5'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let arts = {};

  async function poll5Ports(){
    try{
      const r = await fetch('/static/v535_5port_artifacts.json?t=' + Date.now());
      if(r.ok) arts = await r.json();
    }catch(e){}
  }
  poll5Ports(); setInterval(poll5Ports, 4000);

  const slots = Array.of(
    {p:'8330',ang:-1.5708,col:'#00ffcc',fmt:a=>a.shader_id+' | V:'+a.vertices},
    {p:'8335',ang:-0.3142,col:'#4ade80',fmt:a=>'LX:'+a.twist_lx+' | J0:'+a.joints[0]},
    {p:'8340',ang:0.9425,col:'#facc15',fmt:a=>'KEM:'+a.kem_hex.slice(0,10)},
    {p:'8350',ang:2.1991,col:'#a78bfa',fmt:a=>'HDC:'+a.popcount+' | '+a.free_mb+'M'},
    {p:'8090',ang:3.4558,col:'#38bdf8',fmt:a=>'AST:'+a.ast_sha+' ('+a.verified_py+'py)'}
  );

  function drawBadges(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48, R = Math.min(x0, y0) * 0.62;
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.font = 'bold 8.5px monospace';
    slots.forEach(s => {
      const a = arts[s.p];
      if(!a) return;
      const px = x0 + Math.cos(s.ang) * R, py = y0 + Math.sin(s.ang) * R * 0.76;
      cx.fillStyle = s.col;
      cx.fillText('OUT -> ' + s.fmt(a), px - 46, py + 33);
    });
    requestAnimationFrame(drawBadges);
  }
  drawBadges();
})();
