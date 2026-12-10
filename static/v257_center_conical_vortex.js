(function(){
  const cvs = document.createElement("canvas");
  cvs.id = "center-conical-vortex";
  cvs.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:5;background:transparent !important;";
  document.body.appendChild(cvs);
  const ctx = cvs.getContext("2d");

  function resize(){ cvs.width = window.innerWidth; cvs.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);

  function loop(){
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    const cx = cvs.width * 0.5, cy = cvs.height * 0.48;
    const t = Date.now() * 0.0018;
    const rings = 5;
    for (let r = 1; r <= rings; r++) {
      const radX = 36 + r * 28;
      const radY = 10 + r * 7;
      const yOff = (r - 3) * 26;
      ctx.strokeStyle = r % 2 === 0 ? "rgba(0, 255, 136, 0.28)" : "rgba(0, 240, 255, 0.34)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy + yOff, radX, radY, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        const a = t + (k * Math.PI / 3) + (r * 0.25);
        const px = cx + Math.cos(a) * radX;
        const py = (cy + yOff) + Math.sin(a) * radY;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 95);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();