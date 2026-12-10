(function(){
  const box = document.createElement("div");
  box.id = "giant-robot-mini-hud";
  box.style.cssText = "position:fixed;top:405px;left:10px;z-index:99997;background:rgba(3,9,18,0.94);border:1px solid #00f0ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.35);width:235px;";
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <b>GIANT ROBOT // 8324</b>
      <div>
        <button id="rb-tts" style="background:#091d36;color:#00ff88;border:1px solid #00ff88;border-radius:3px;font-size:8px;padding:1px 4px;font-family:monospace;cursor:pointer;margin-right:4px;">TTS:ON</button>
        <a href="http://localhost:8324/" target="_blank" style="color:#00ff88;text-decoration:none;">[3D &nearr;]</a>
      </div>
    </div>
    <div id="robot-hud-out" style="margin:4px 0;color:#e6ffff;line-height:1.4;">LINKING 8324...</div>
    <div id="robot-voice-log" style="color:#88d8e6;font-size:8px;min-height:11px;">VOICE: READY</div>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <button id="rb-auto" style="flex:1;background:#091d36;color:#00ff88;border:1px solid #00ff88;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">AUTO</button>
      <button id="rb-over" style="flex:1;background:#091d36;color:#ffdd66;border:1px solid #ffdd66;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">OVERDRIVE</button>
      <button id="rb-lock" style="flex:1;background:#091d36;color:#ff4466;border:1px solid #ff4466;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">LOCK</button>
      <button id="rb-mic" style="background:#091d36;color:#00f0ff;border:1px solid #00f0ff;border-radius:3px;font-size:8px;padding:3px 6px;font-family:monospace;cursor:pointer;">MIC</button>
    </div>
  `;
  document.body.appendChild(box);

  const out = document.getElementById("robot-hud-out");
  const vlog = document.getElementById("robot-voice-log");
  const ttsBtn = document.getElementById("rb-tts");
  let ttsEnabled = true;
  let lastState = { manual_gain: 1.0, rot_speed: 0.015, mode: "AUTO" };

  function speakConfirm(msg){
    if (!ttsEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(msg);
    u.rate = 1.08;
    u.pitch = 0.92;
    window.speechSynthesis.speak(u);
  }

  ttsBtn.onclick = () => {
    ttsEnabled = !ttsEnabled;
    ttsBtn.textContent = ttsEnabled ? "TTS:ON" : "TTS:OFF";
    ttsBtn.style.color = ttsEnabled ? "#00ff88" : "#ff4466";
    ttsBtn.style.borderColor = ttsEnabled ? "#00ff88" : "#ff4466";
    if (!ttsEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  async function sendCmd(payload, confirmText){
    try {
      await fetch("http://localhost:8324/robot-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (confirmText) speakConfirm(confirmText);
      pollRobot();
    } catch (e) {
      speakConfirm("Port 8324 offline");
    }
  }

  document.getElementById("rb-auto").onclick = () => sendCmd({ mode: "AUTO" }, "Auto mode engaged");
  document.getElementById("rb-over").onclick = () => sendCmd({ mode: "OVERDRIVE" }, "Overdrive engaged");
  document.getElementById("rb-lock").onclick = () => sendCmd({ mode: "LOCK" }, "Actuators locked");

  document.getElementById("rb-mic").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { vlog.textContent = "VOICE: API UNAVAILABLE"; return; }
    const rec = new SR();
    rec.lang = "en-US";
    const micBtn = document.getElementById("rb-mic");
    micBtn.textContent = "...";
    vlog.textContent = "VOICE: LISTENING...";
    rec.onresult = (ev) => {
      const cmd = ev.results.item(0).item(0).transcript.toUpperCase();
      vlog.textContent = "HEARD: " + cmd;
      const patch = {};
      const notes = Array.of();
      if (cmd.includes("OVERDRIVE")) { patch.mode = "OVERDRIVE"; notes.push("Overdrive engaged"); }
      if (cmd.includes("LOCK") || cmd.includes("FREEZE")) { patch.mode = "LOCK"; notes.push("Actuators locked"); }
      if (cmd.includes("AUTO") || cmd.includes("RESET")) {
        patch.mode = "AUTO"; patch.manual_gain = 1.0; patch.rot_speed = 0.015;
        notes.push("Systems reset to auto");
      }
      if (cmd.includes("SPIN FAST") || cmd.includes("MAX SPIN")) { patch.rot_speed = 0.065; notes.push("Maximum rotation speed"); }
      if (cmd.includes("SLOW SPIN")) { patch.rot_speed = 0.008; notes.push("Slow rotation"); }
      if (cmd.includes("HALT") || cmd.includes("STOP SPIN") || cmd.includes("STOP ROTATION")) { patch.rot_speed = 0; notes.push("Rotation halted"); }
      if (cmd.includes("BOOST GAIN") || cmd.includes("MAX GAIN")) {
        patch.manual_gain = Math.min(3.0, Number((lastState.manual_gain + 0.5).toFixed(1)));
        notes.push("Gain boosted to " + patch.manual_gain + "x");
      }
      if (cmd.includes("LOWER GAIN") || cmd.includes("CUT GAIN")) {
        patch.manual_gain = Math.max(0.2, Number((lastState.manual_gain - 0.5).toFixed(1)));
        notes.push("Gain reduced to " + patch.manual_gain + "x");
      }
      if (cmd.includes("NORMAL GAIN")) { patch.manual_gain = 1.0; notes.push("Gain normalized"); }

      if (Object.keys(patch).length > 0) {
        sendCmd(patch, notes.join(". "));
      } else {
        speakConfirm("Command not recognized");
      }
    };
    rec.onend = () => { micBtn.textContent = "MIC"; };
    rec.start();
  };

  async function pollRobot(){
    try {
      const r = await fetch("http://localhost:8324/robot-telemetry");
      const d = await r.json();
      lastState = d.control || lastState;
      const modes = Array.of("AUTO", "OVERDRIVE", "LOCK");
      const activeMode = modes.includes(lastState.mode) ? lastState.mode : "AUTO";
      const col = activeMode === "OVERDRIVE" ? "#ffdd66" : (activeMode === "LOCK" ? "#ff4466" : "#00ff88");
      out.innerHTML = `GAIN: <b>${d.actuator_gain}x</b> | SPIN: <b>${lastState.rot_speed}</b> | <b style="color:${col}">${activeMode}</b><br>CORE: <b>${d.limbs.core_reactor}%</b> | RAM: <b>${d.system.ram_pct}%</b>`;
    } catch (e) {
      out.textContent = "PORT 8324 STANDBY";
    }
  }
  pollRobot();
  setInterval(pollRobot, 3000);
})();