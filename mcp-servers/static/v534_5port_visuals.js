(function(){
  if(window.__V534__) return; window.__V534__ = true;
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'4'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const nodes = Array.of(
    {port:8330,model:'ASTRA-177B',job:'3D/5D SHADERS',col:'#00ffcc',ang:-1.5708},
    {port:8335,model:'OPENVLA-7B',job:'7-DOF TWIST',col:'#4ade80',ang:-0.3142},
    {port:8340,model:'PQC-KEM1024',job:'MERKLE SEALS',col:'#facc15',ang:0.9425},
    {port:8350,model:'HDC-10KBIT',job:'DRIFT VECTORS',col:'#a78bfa',ang:2.1991},
    {port:8090,model:'FORENSIC-AST',job:'WAL & AST AUDIT',col:'#38bdf8',ang:3.4558}
  );
  let t = 0;
  function drawPentagon(){
    cv.width = innerWidth; cv.height = innerHeight;
    const x0 = cv.width * 0.5, y0 = cv.height * 0.48;
    const R = Math.min(x0, y0) * 0.62;
    cx.clearRect(0, 0, cv.width, cv.height);

    const pts = nodes.map(n => ({
      ...n,
      x: x0 + Math.cos(n.ang) * R,
      y: y0 + Math.sin(n.ang) * R * 0.76
    }));

    // Pentagon perimeter + cross-synthesis spokes
    pts.forEach((p, i) => {
      const nxt = pts[(i + 1) % pts.length];
      cx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      cx.lineWidth = 1.4;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(nxt.x, nxt.y); cx.stroke();

      cx.strokeStyle = p.col; cx.globalAlpha = 0.24;
      cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(x0, y0); cx.stroke();
      cx.globalAlpha = 1;

      // Unique artifact packet pulsing from each port to the synthesis core
      const prog = (t * 0.7 + i * 0.2) % 1;
      const px = p.x + (x0 - p.x) * prog, py = p.y + (y0 - p.y) * prog;
      cx.fillStyle = p.col;
      cx.beginPath(); cx.arc(px, py, 3.2, 0, 6.283); cx.fill();

      // Node ring + label
      cx.strokeStyle = p.col; cx.lineWidth = 1.8;
      cx.beginPath(); cx.arc(p.x, p.y, 11 + Math.sin(t * 3 + i) * 2, 0, 6.283); cx.stroke();
      cx.fillStyle = p.col;
      cx.beginPath(); cx.arc(p.x, p.y, 4.5, 0, 6.283); cx.fill();

      cx.font = 'bold 9px monospace';
      cx.fillText(':' + p.port + ' // ' + p.model, p.x - 42, p.y - 16);
      cx.fillStyle = '#e2e8f0'; cx.font = '8px monospace';
      cx.fillText('[' + p.job + ']', p.x - 36, p.y + 22);
    });

    t += 0.02; requestAnimationFrame(drawPentagon);
  }
  drawPentagon();
})();
