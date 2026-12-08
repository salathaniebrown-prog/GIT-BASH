(() => {
  if (window.__astraHarmonicV89) return;
  window.__astraHarmonicV89 = true;

  let soundOn = true;
  let audioCtx = null;

  function playHarmonic(freqs = Array.of(432, 528, 660), dur = 0.22) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + dur + idx * 0.04);
      });
    } catch (_) {}
  }

  // Live .json_vault Ridge Stream Overlay
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  const pulses = [];
  let lastSig = "";

  async function pollVaultStream() {
    try {
      const r = await fetch("/api/vault-stream");
      if (!r.ok) return;
      const d = await r.json();
      const files = d.recent || [];
      const sig = files.map(x => x.name + x.mtime).join("|");
      if (sig && sig !== lastSig) {
        lastSig = sig;
        files.slice(0, 3).forEach((f, idx) => {
          pulses.push({
            name: f.name,
            bytes: f.size,
            x: w * (0.32 + idx * 0.18),
            y: h * (0.56 + (idx % 2) * 0.06),
            life: 1.0
          });
        });
        playHarmonic([432, 648], 0.18);
      }
    } catch (_) {}
  }
  pollVaultStream();
  setInterval(pollVaultStream, 4000);

  // Hook buttons for WebAudio harmonic feedback + SOUND toggle
  setTimeout(() => {
    const bar = document.getElementById("astra-v86-bar");
    if (bar && !document.getElementById("btn-sound-v89")) {
      const sBtn = document.createElement("button");
      sBtn.id = "btn-sound-v89";
      sBtn.textContent = "AUDIO: ON";
      sBtn.style.cssText = "background:rgba(179,136,255,0.18);border:1px solid #b388ff;color:#d1c4e9;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;";
      sBtn.onclick = () => {
        soundOn = !soundOn;
        sBtn.textContent = soundOn ? "AUDIO: ON" : "AUDIO: OFF";
        if (soundOn) playHarmonic([528, 792], 0.18);
      };
      bar.appendChild(sBtn);
    }

    const bind = (id, freqs) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => playHarmonic(freqs, 0.28));
    };
    bind("btn-shed-ram", [396, 528, 792]);
    bind("btn-verify-coin", [528, 660, 880]);
    bind("btn-sleep-lock", [440, 330, 220]);
  }, 1300);

  function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, w, h);
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.y -= 0.25;
      p.life -= 0.008;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.strokeStyle = "#84ffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 12, p.y - 12);
      ctx.lineTo(p.x + 108, p.y - 12);
      ctx.stroke();

      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 9px monospace";
      ctx.fillStyle = "#b2ebf2";
      ctx.fillText(`VAULT: ${p.name.slice(0, 14)} (${p.bytes}B)`, p.x + 14, p.y - 15);
      ctx.globalAlpha = 1;
      if (p.life <= 0) pulses.splice(i, 1);
    }
  }
  loop();
})();
