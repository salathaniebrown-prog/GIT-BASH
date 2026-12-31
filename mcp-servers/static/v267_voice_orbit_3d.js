(function(){
  const qEl = document.getElementById("moe-q");
  const sendBtn = document.getElementById("moe-send");
  const outEl = document.getElementById("moe-out");
  if (!qEl || !sendBtn) return;

  let angle = 0, spinSpeed = 0, tiltDeg = 0, scaleVal = 1.0;

  function applyTransform(){
    const layers = Array.of(document.getElementById("center-conical-vortex"), document.getElementById("celestial-optical-layer"));
    layers.forEach(el => {
      if (el) {
        el.style.transformOrigin = "50% 48%";
        el.style.transform = `perspective(900px) rotateX(${tiltDeg}deg) rotateZ(${angle.toFixed(1)}deg) scale(${scaleVal})`;
      }
    });
  }

  function orbitTick(){
    if (spinSpeed !== 0) {
      angle = (angle + spinSpeed) % 360;
      applyTransform();
    }
    requestAnimationFrame(orbitTick);
  }
  requestAnimationFrame(orbitTick);

  function parseOrbit(cmd){
    const c = cmd.toLowerCase();
    if (c.includes("orbit") || c.includes("spin")) { spinSpeed = 0.65; }
    else if (c.includes("stop") || c.includes("halt") || c.includes("freeze")) { spinSpeed = 0; }
    else if (c.includes("tilt")) { tiltDeg = tiltDeg === 0 ? 28 : 0; }
    else if (c.includes("zoom")) { scaleVal = 1.32; }
    else if (c.includes("reset")) { spinSpeed = 0; angle = 0; tiltDeg = 0; scaleVal = 1.0; }
    applyTransform();
  }

  const prevSend = sendBtn.onclick;
  sendBtn.onclick = async () => {
    const val = qEl.value.trim();
    if (val) parseOrbit(val);
    if (prevSend) await prevSend();
  };
  if (outEl) outEl.textContent = "VOICE/CMD: ORBIT | SPIN | TILT | ZOOM | RESET";
})();