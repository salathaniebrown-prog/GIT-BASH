(() => {
  if (window.__astraHoloV79) return;
  window.__astraHoloV79 = true;

  const style = document.createElement("style");
  style.textContent = `
    #astra-holo-panel {
      position: fixed; top: 54px; right: 12px; width: 235px; z-index: 42;
      background: rgba(6, 12, 22, 0.90); border: 1px solid #b388ff;
      border-radius: 6px; padding: 8px; font-family: monospace; color: #e0f7fa;
      box-shadow: 0 0 18px rgba(179, 136, 255, 0.22); backdrop-filter: blur(4px);
    }
    .holo-hdr {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 10px; border-bottom: 1px solid rgba(179, 136, 255, 0.3);
      padding-bottom: 5px; margin-bottom: 6px; gap: 4px;
    }
    .holo-badge {
      padding: 2px 5px; border-radius: 3px; border: 1px solid #00e5ff;
      color: #00e5ff; font-size: 9px; cursor: pointer; background: rgba(0,229,255,0.1);
    }
    #holo-face-canvas {
      width: 100%; height: 155px; display: block;
      background: radial-gradient(circle at center, rgba(18,32,58,0.85), rgba(4,8,16,0.95));
      border: 1px solid rgba(0, 229, 255, 0.25); border-radius: 4px;
    }
    #holo-brief-btn {
      width: 100%; margin-top: 6px; padding: 5px; font-family: monospace; font-size: 10px;
      font-weight: bold; color: #00e5ff; background: rgba(0, 229, 255, 0.14);
      border: 1px solid #00e5ff; border-radius: 4px; cursor: pointer;
    }
    #holo-brief-btn:hover { background: rgba(0, 229, 255, 0.28); }
    .holo-log {
      margin-top: 6px; font-size: 9px; line-height: 1.35; color: #b2ebf2;
      max-height: 105px; overflow-y: auto; border-top: 1px solid rgba(255,255,255,0.1);
      padding-top: 5px;
    }
    .holo-sec { color: #b388ff; font-weight: bold; margin-top: 3px; }
  `;
  document.head.appendChild(style);

  const panel = document.createElement("div");
  panel.id = "astra-holo-panel";
  panel.innerHTML = `
    <div class="holo-hdr">
      <span style="color:#b388ff;font-weight:bold;">HOLOGRAM CORE</span>
      <span class="holo-badge" id="holo-mic-tgl">MIC: AUTO</span>
      <span class="holo-badge" id="holo-vox-tgl">VOICE: ON</span>
      <span style="color:#ff5252;cursor:pointer;font-weight:bold;" onclick="document.getElementById('astra-holo-panel').remove()">[X]</span>
    </div>
    <canvas id="holo-face-canvas" width="220" height="155"></canvas>
    <button id="holo-brief-btn">SPEAK BRIEFING</button>
    <div class="holo-log">
      <div class="holo-sec">[DIRECTIVES]</div>
      <div>ACTIVE MESH: 8310 MCP // 8321 CORE</div>
      <div>TOPOLOGY: AST EDGES + L7 PORT LINKS</div>
      <div class="holo-sec">[ARTIFACTS // LIVE]</div>
      <div>astra_spatial_3d_server.py</div>
      <div>astra_msp_engine.py [SHIELDED]</div>
      <div>causal_nexus_graph // active_telemetry</div>
    </div>
  `;
  document.body.appendChild(panel);

  // Shift right-side view buttons down slightly so HOLOGRAM CORE sits cleanly above them
  const globalBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
  if (globalBtn && globalBtn.parentElement) {
    globalBtn.parentElement.style.top = "385px";
  }

  // 3D Wireframe Hologram Head / Mesh Renderer
  const canvas = document.getElementById("holo-face-canvas");
  const ctx = canvas.getContext("2d");
  let t = 0, speaking = false, voiceOn = true;

  function drawHologram() {
    t += 0.035;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2, cy = canvas.height / 2 + 4;
    const yaw = Math.sin(t * 0.7) * 0.32;

    // Outer targeting brackets
    ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 10, canvas.width - 36, canvas.height - 20);

    // Latitude & Longitude wireframe head contours
    const rings = 11;
    for (let i = -rings; i <= rings; i++) {
      const v = i / rings;
      const y = cy + v * 58;
      const profile = Math.cos(v * Math.PI * 0.48) * (1 - 0.14 * Math.max(0, v));
      const rx = 44 * profile;
      if (rx <= 1) continue;

      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.25) {
        const x3d = Math.sin(a + yaw) * rx;
        const z3d = Math.cos(a + yaw) * rx;
        const px = cx + x3d;
        const py = y + z3d * 0.16;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = Math.abs(v) < 0.15 ? "rgba(255, 215, 64, 0.65)" : "rgba(0, 229, 255, 0.42)";
      ctx.stroke();
    }

    // Vertical meridian lines
    for (let m = -4; m <= 4; m++) {
      const lon = (m / 4) * 1.25 + yaw;
      ctx.beginPath();
      for (let v = -1; v <= 1.02; v += 0.1) {
        const y = cy + v * 58;
        const profile = Math.cos(v * Math.PI * 0.48) * (1 - 0.14 * Math.max(0, v));
        const rx = 44 * profile;
        const px = cx + Math.sin(lon) * rx;
        const py = y + Math.cos(lon) * rx * 0.16;
        if (v === -1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "rgba(179, 136, 255, 0.38)";
      ctx.stroke();
    }

    // Glowing holographic eyes + reactive voice waveform mouth
    const eyeShift = Math.sin(yaw) * 18;
    ctx.fillStyle = "#ffd740";
    ctx.fillRect(cx - 16 + eyeShift, cy - 12, 8, 3);
    ctx.fillRect(cx + 8 + eyeShift, cy - 12, 8, 3);

    const mouthOpen = speaking ? (2 + Math.abs(Math.sin(t * 7)) * 7) : 1.5;
    ctx.strokeStyle = speaking ? "#00e676" : "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 11 + eyeShift, cy + 20 - mouthOpen / 2, 22, mouthOpen);

    requestAnimationFrame(drawHologram);
  }
  drawHologram();

  document.getElementById("holo-vox-tgl").onclick = (e) => {
    voiceOn = !voiceOn;
    e.target.textContent = voiceOn ? "VOICE: ON" : "VOICE: OFF";
  };

  document.getElementById("holo-brief-btn").onclick = () => {
    const msg = "Astra Spatial Core online. Five of five nodes active. MCP port 8310 shielded with 1,814 KEV signatures. Causal nexus stability nominal.";
    speaking = true;
    if (voiceOn && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(msg);
      u.rate = 1.04;
      u.pitch = 0.92;
      u.onend = () => { speaking = false; };
      window.speechSynthesis.speak(u);
    } else {
      setTimeout(() => { speaking = false; }, 2500);
    }
  };
})();
