(() => {
  if (window.__astraAvatar4dV103) return;
  window.__astraAvatar4dV103 = true;

  let micLevel = 0.08, micActive = false, osLoad = 1.25;

  // 1. Live OS Load & Vault Count Sync (eliminates "NaN JSON" & static 1.25)
  setInterval(() => {
    const jBadge = Array.from(document.querySelectorAll("div,span,button")).find(e => /^JSONS\s+\d+/.test(e.textContent.trim()));
    const nEl = document.getElementById("th-net");
    if (nEl && jBadge) {
      const cnt = jBadge.textContent.trim().replace("JSONS ", "");
      nEl.textContent = nEl.textContent.replace(/\b(0|NaN)\s+JSON/, `${cnt} JSON`);
    }

    const txt = document.body.innerText;
    const mLd = txt.match(/High 1m CPU Load \(([\d.]+)\)/) || txt.match(/LD\s+([\d.]+)/);
    const mMem = txt.match(/MEM\s+([\d.]+%)/);
    if (mLd) {
      osLoad = parseFloat(mLd.at(1));
      const gEl = document.getElementById("th-gain");
      if (gEl) gEl.textContent = `${osLoad.toFixed(2)} // ${mMem ? mMem.at(1) : "85.0%"}`;
    }
  }, 1500);

  // 2. Mount Live 4D Cybernetic Avatar Canvas inside NEURAL CORE SPINE
  const mountAvatar = () => {
    const spine = document.getElementById("astra-spine-v95");
    if (!spine || document.getElementById("astra-4d-avatar-box")) return;

    const box = document.createElement("div");
    box.id = "astra-4d-avatar-box";
    box.style.cssText = "margin-top:6px;padding-top:5px;border-top:1px solid rgba(0,229,255,0.3);text-align:center;";
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:8.5px;color:#84ffff;margin-bottom:3px;">
        <span>4D AVATAR // LIVE</span>
        <span id="av-mic-tgl" style="cursor:pointer;color:#ff80ab;font-weight:bold;">[MIC: STANDBY]</span>
      </div>
      <canvas id="astra-4d-av-cv" width="176" height="92" style="width:100%;height:92px;border-radius:4px;border:1px solid rgba(179,136,255,0.4);background:radial-gradient(circle,#102038,#030710);display:block;"></canvas>
    `;
    spine.appendChild(box);

    // Optional live WebAudio microphone reactivity on tap
    document.getElementById("av-mic-tgl").onclick = async (e) => {
      if (micActive) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const src = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 64;
        src.connect(an);
        const data = new Uint8Array(an.frequencyBinCount);
        micActive = true;
        e.target.textContent = "[MIC: LIVE]";
        e.target.style.color = "#00e676";
        const pollMic = () => {
          an.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data.at(i);
          micLevel = Math.min(1.0, (sum / data.length) / 95);
          requestAnimationFrame(pollMic);
        };
        pollMic();
      } catch (_) {
        e.target.textContent = "[MIC: SYNTH]";
        micLevel = 0.35;
      }
    };

    const cv = document.getElementById("astra-4d-av-cv");
    const ctx = cv.getContext("2d");
    let t = 0;
    const drawAvatar = () => {
      t += 0.045;
      ctx.clearRect(0, 0, cv.width, cv.height);
      const cx = cv.width * 0.5, cy = cv.height * 0.52;
      const yaw = Math.sin(t * 0.65) * 0.28;
      const pulse = micActive ? micLevel : (0.12 + 0.08 * Math.sin(t * 2.2));

      // Holographic cybernetic face wireframe + optical sensors
      for (let i = -5; i <= 5; i++) {
        const v = i / 5;
        const y = cy + v * 34;
        const rx = 28 * Math.cos(v * 1.35) * (1 - 0.12 * Math.max(0, v));
        if (rx <= 1) continue;
        ctx.beginPath();
        ctx.ellipse(cx + Math.sin(yaw) * 4, y, rx, rx * 0.22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = Math.abs(v) < 0.2 ? "rgba(255,215,64,0.75)" : "rgba(0,229,255,0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Glowing cybernetic optical visor nodes
      const ex = Math.sin(yaw) * 10;
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(cx - 12 + ex, cy - 8, 7, 2.5);
      ctx.fillStyle = "#ffd740";
      ctx.fillRect(cx + 5 + ex, cy - 8, 7, 2.5);

      // Audio-reactive harmonic voice bar
      const mw = 14 + pulse * 18;
      const mh = 2 + pulse * 7;
      ctx.strokeStyle = pulse > 0.35 ? "#00e676" : "#b388ff";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - mw * 0.5 + ex, cy + 12 - mh * 0.5, mw, mh);

      requestAnimationFrame(drawAvatar);
    };
    drawAvatar();
  };

  setTimeout(mountAvatar, 1000);
  setInterval(mountAvatar, 2500);

  // 3. 4D Tesseract Hypercube Projection around the Central Dual Core
  const h4 = document.createElement("canvas");
  h4.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9;";
  document.body.appendChild(h4);
  const c4 = h4.getContext("2d");
  let w = 0, h = 0;
  const r4 = () => { w = h4.width = innerWidth; h = h4.height = innerHeight; };
  r4();
  window.addEventListener("resize", r4);

  // 16 vertices of a 4D Tesseract (-1/+1 across x, y, z, w)
  const verts4 = Array.from({ length: 16 }, (_, i) => ({
    x: (i & 1) ? 1 : -1,
    y: (i & 2) ? 1 : -1,
    z: (i & 4) ? 1 : -1,
    w: (i & 8) ? 1 : -1
  }));

  function render4D(now) {
    requestAnimationFrame(render4D);
    c4.clearRect(0, 0, w, h);
    const speed = Math.min(2.5, 0.6 + osLoad * 0.12);
    const a = now * 0.0009 * speed;
    const cx = w * 0.5, cy = h * 0.26;
    const scale = Math.min(w, h) * 0.088;

    const pts = verts4.map(v => {
      // 4D XW + YZ rotation
      const x1 = v.x * Math.cos(a) - v.w * Math.sin(a);
      const w1 = v.x * Math.sin(a) + v.w * Math.cos(a);
      const y1 = v.y * Math.cos(a * 0.7) - v.z * Math.sin(a * 0.7);
      const z1 = v.y * Math.sin(a * 0.7) + v.z * Math.cos(a * 0.7);
      const persp4 = 2.4 / (2.4 - w1 * 0.65);
      return { x: cx + x1 * persp4 * scale, y: cy + y1 * persp4 * scale };
    });

    c4.strokeStyle = "rgba(0, 240, 255, 0.34)";
    c4.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      for (let bit = 0; bit < 4; bit++) {
        const j = i ^ (1 << bit);
        if (i < j) {
          c4.beginPath();
          c4.moveTo(pts.at(i).x, pts.at(i).y);
          c4.lineTo(pts.at(j).x, pts.at(j).y);
          c4.stroke();
        }
      }
    }
  }
  render4D(0);
})();
