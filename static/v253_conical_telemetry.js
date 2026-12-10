(function(){
  const hud = document.createElement("div");
  hud.id = "conical-telem-hud";
  hud.style.cssText = "position:fixed;bottom:48px;right:12px;z-index:99998;background:rgba(0,0,0,0.92);border:1px solid #00f0ff;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.28);width:210px;";
  hud.innerHTML = "<b>[CONICAL TELEMETRY]</b><br><canvas id=\"cone-mini-cvs\" width=\"190\" height=\"74\" style=\"display:block;margin:4px 0;background:#000;border:1px solid #004455;\"></canvas><div id=\"cone-readout\">SYNCING CONE...</div>";
  document.body.appendChild(hud);

  const cvs = document.getElementById("cone-mini-cvs");
  const ctx = cvs.getContext("2d");
  const out = document.getElementById("cone-readout");
  let cData = { apex_z: 2.5, base_r: 1.2, flux_hz: 97.5, phase_deg: 0, lock: true };

  async function pollCone(){
    try {
      const r = await fetch("http://localhost:8323/status");
      const d = await r.json();
      if (d.conical) cData = d.conical;
      out.innerHTML = `APEX:${cData.apex_z} | RAD:${cData.base_r} | ${cData.flux_hz}Hz<br>PHASE:${cData.phase_deg}° | LOCK:${cData.lock ? "ACTIVE" : "SEEK"}`;
    } catch(e) {}
  }
  pollCone();
  setInterval(pollCone, 2500);

  function drawCone(){
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, cvs.width, cvs.height);
    const cx = 95, topY = 10, botY = 62;
    const rx = Math.min(82, Math.max(24, cData.base_r * 38));
    const ry = 10;
    const rot = (Date.now() * 0.0025);

    ctx.strokeStyle = cData.lock ? "#00ff88" : "#00f0ff";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, botY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI / 4);
      const px = cx + Math.cos(a) * rx;
      const py = botY + Math.sin(a) * ry;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(0,240,255,0.75)" : "rgba(0,255,136,0.45)";
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    requestAnimationFrame(drawCone);
  }
  requestAnimationFrame(drawCone);
})();