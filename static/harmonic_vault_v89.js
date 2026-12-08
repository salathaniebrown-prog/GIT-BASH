(() => {
  if (window.__astraHarmonicV91) return;
  window.__astraHarmonicV91 = true;

  let soundOn = true;
  let audioCtx = null;

  function playHarmonic(freqs, dur) {
    if (!soundOn) return;
    const list = freqs || Array.of(432, 528, 660);
    const len = dur || 0.24;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      list.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + len);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + len + idx * 0.04);
      });
    } catch (_) {}
  }

  const cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10;";
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, lastSig = "", lastPkts = 0;
  const pulses = Array.of();
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  async function pollVaultAndOs() {
    try {
      const rOs = await fetch("/api/os-live");
      if (rOs.ok) {
        const o = await rOs.json();
        const delta = lastPkts > 0 ? Math.max(0, o.pkts - lastPkts) : 0;
        lastPkts = o.pkts;
        const mEl = Array.from(document.querySelectorAll("div")).find(d => d.textContent.includes("pkt/s (OS)"));
        if (mEl) mEl.textContent = `${delta} pkt/s (OS) // LD ${Number(o.load).toFixed(2)}`;
      }
    } catch (_) {}

    try {
      const r = await fetch("/api/vault-stream");
      if (!r.ok) return;
      const d = await r.json();
      const files = d.recent || Array.of();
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
        playHarmonic(Array.of(432, 648), 0.18);
      }
    } catch (_) {}
  }
  pollVaultAndOs();
  setInterval(pollVaultAndOs, 3500);

  setTimeout(() => {
    const bar = document.getElementById("astra-v86-bar");
    if (bar && !document.getElementById("btn-sound-v91")) {
      const sBtn = document.createElement("button");
      sBtn.id = "btn-sound-v91";
      sBtn.textContent = "AUDIO: ON";
      sBtn.style.cssText = "background:rgba(179,136,255,0.18);border:1px solid #b388ff;color:#d1c4e9;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;";
      sBtn.onclick = () => {
        soundOn = !soundOn;
        sBtn.textContent = soundOn ? "AUDIO: ON" : "AUDIO: OFF";
        if (soundOn) playHarmonic(Array.of(528, 792), 0.18);
      };
      bar.appendChild(sBtn);
    }

    const bind = (id, freqs) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => playHarmonic(freqs, 0.28));
    };
    bind("btn-shed-ram", Array.of(396, 528, 792));
    bind("btn-verify-coin", Array.of(528, 660, 880));
    bind("btn-sleep-lock", Array.of(440, 330, 220));
  }, 1200);

  function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, w, h);
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses.at(i);
      p.y -= 0.25;
      p.life -= 0.008;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.strokeStyle = "#84ffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 12, p.y - 12);
      ctx.lineTo(p.x + 112, p.y - 12);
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
