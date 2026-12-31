(function(){
  let micMode = false, analyser = null, bins = null, telemEnergy = 0.25;

  const btn = document.createElement("button");
  btn.textContent = "PULSE: TELEM";
  btn.style.cssText = "position:fixed;bottom:12px;right:168px;z-index:99999;background:#000000;color:#00f0ff;border:1px solid #00f0ff;border-radius:5px;padding:5px 9px;font-family:monospace;font-size:11px;font-weight:bold;box-shadow:0 0 12px rgba(0,240,255,0.4);cursor:pointer;";
  document.body.appendChild(btn);

  btn.onclick = async () => {
    if (!micMode) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        ctx.createMediaStreamSource(stream).connect(analyser);
        bins = new Uint8Array(analyser.frequencyBinCount);
        micMode = true;
        btn.textContent = "PULSE: MIC+TELEM";
        btn.style.color = "#00ff88";
        btn.style.borderColor = "#00ff88";
      } catch (e) {
        btn.textContent = "MIC BLOCKED";
        setTimeout(() => { btn.textContent = "PULSE: TELEM"; }, 1500);
      }
    } else {
      micMode = false;
      btn.textContent = "PULSE: TELEM";
      btn.style.color = "#00f0ff";
      btn.style.borderColor = "#00f0ff";
    }
  };

  async function sampleTelem(){
    try {
      const r = await fetch("http://localhost:8323/status");
      const d = await r.json();
      const activePorts = Object.values(d.ports || {}).filter(Boolean).length;
      const ramFactor = Math.min(1, Math.max(0.1, (1000 - (d.ram_mb || 600)) / 800));
      telemEnergy = Math.min(1, (activePorts * 0.14) + (ramFactor * 0.35));
    } catch (e) { telemEnergy = 0.15; }
  }
  sampleTelem();
  setInterval(sampleTelem, 3000);

  function frame(){
    let audioLevel = 0;
    if (micMode && analyser && bins) {
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 0; i < 8; i++) sum += bins[i];
      audioLevel = (sum / (8 * 255));
    }
    const pulse = Math.min(1.0, (telemEnergy * 0.6) + (audioLevel * 1.1) + (Math.sin(Date.now() / 320) * 0.08));
    const glowPx = Math.round(10 + pulse * 26);
    const bright = (1.02 + pulse * 0.22).toFixed(2);
    const cvs = document.querySelector("canvas");
    if (cvs) {
      cvs.style.filter = `contrast(1.34) saturate(1.48) brightness(${bright}) drop-shadow(0 0 ${glowPx}px rgba(0, 240, 255, ${(0.22 + pulse * 0.48).toFixed(2)}))`;
    }
    const badge = document.getElementById("elite-guard-hud-badge");
    if (badge) {
      badge.style.boxShadow = `0 0 ${Math.round(10 + pulse * 20)}px rgba(0, 255, 136, ${(0.25 + pulse * 0.5).toFixed(2)})`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();