(() => {
  if (window.__astraV94) return;
  window.__astraV94 = true;

  let soundOn = true, audioCtx = null;
  function chime(freqs, dur) {
    if (!soundOn) return;
    const list = freqs || Array.of(432, 528, 660);
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      list.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = i === 0 ? "sine" : "triangle";
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + (dur || 0.22));
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + i * 0.04); o.stop(now + (dur || 0.22) + i * 0.04);
      });
    } catch (_) {}
  }

  // Ensure FULL MATRIX & LAYER CONTROL drawer stays visible
  const ensureMatrix = () => {
    const drawer = Array.from(document.querySelectorAll("div")).find(d => d.textContent.includes("FULL MATRIX & LAYER CONTROL"));
    if (drawer && drawer.style.display === "none") drawer.style.display = "block";
  };
  setTimeout(ensureMatrix, 600);

  // Sync live OS stats from native /api/real endpoint into REAL-DATA HYPER-MESH card
  async function syncNativeReal() {
    try {
      const r = await fetch("/api/real");
      if (!r.ok) return;
      const d = await r.json();
      const ld = Number(d.load_1m ?? d.load ?? d.cpu_load ?? (d.os && d.os.load_1m) ?? 1.25);
      const mem = Number(d.mem_pct ?? d.memory_percent ?? d.mem ?? (d.os && d.os.mem_pct) ?? 78.0);
      const pkts = Number(d.net_pkts ?? d.packets ?? (d.net && d.net.pkts) ?? 0);
      const jsons = Number(d.vault_count ?? d.jsons ?? (d.vault && d.vault.count) ?? 332);

      const gEl = document.getElementById("th-gain");
      if (gEl) gEl.textContent = `${ld.toFixed(2)} // ${mem.toFixed(1)}%`;
      const nEl = document.getElementById("th-net");
      if (nEl) nEl.textContent = `${pkts} pkt/s // ${jsons} JSON`;
    } catch (_) {}
  }
  syncNativeReal();
  setInterval(syncNativeReal, 3000);

  // Mount AUDIO: ON button inside REAL-DATA HYPER-MESH bar
  setInterval(() => {
    const bar = document.getElementById("astra-v86-bar");
    if (bar && !document.getElementById("btn-audio-v94")) {
      const b = document.createElement("button");
      b.id = "btn-audio-v94";
      b.textContent = "AUDIO: ON";
      b.style.cssText = "background:rgba(179,136,255,0.2);border:1px solid #b388ff;color:#e1bee7;font-family:monospace;font-size:9px;padding:3px 6px;border-radius:4px;cursor:pointer;font-weight:bold;";
      b.onclick = () => {
        soundOn = !soundOn;
        b.textContent = soundOn ? "AUDIO: ON" : "AUDIO: OFF";
        if (soundOn) chime(Array.of(528, 792), 0.2);
      };
      bar.appendChild(b);

      const hook = (id, fr) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", () => chime(fr, 0.26));
      };
      hook("btn-shed-ram", Array.of(396, 528, 792));
      hook("btn-verify-coin", Array.of(528, 660, 880));
      hook("btn-sleep-lock", Array.of(440, 330, 220));
    }
  }, 1000);
})();
