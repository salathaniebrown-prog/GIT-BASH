(function(){
  const box = document.createElement("div");
  box.id = "giant-robot-mini-hud";
  box.style.cssText = "position:fixed;top:405px;left:10px;z-index:99997;background:rgba(3,9,18,0.94);border:1px solid #00f0ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.35);width:235px;";
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <b>GIANT ROBOT // 8324</b>
      <a href="http://localhost:8324/" target="_blank" style="color:#00ff88;text-decoration:none;">[3D &nearr;]</a>
    </div>
    <div id="robot-hud-out" style="margin:4px 0;color:#e6ffff;line-height:1.4;">LINKING 8324...</div>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <button id="rb-auto" style="flex:1;background:#091d36;color:#00ff88;border:1px solid #00ff88;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">AUTO</button>
      <button id="rb-over" style="flex:1;background:#091d36;color:#ffdd66;border:1px solid #ffdd66;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">OVERDRIVE</button>
      <button id="rb-lock" style="flex:1;background:#091d36;color:#ff4466;border:1px solid #ff4466;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;cursor:pointer;">LOCK</button>
      <button id="rb-mic" style="background:#091d36;color:#00f0ff;border:1px solid #00f0ff;border-radius:3px;font-size:8px;padding:3px 6px;font-family:monospace;cursor:pointer;">MIC</button>
    </div>
  `;
  document.body.appendChild(box);

  const out = document.getElementById("robot-hud-out");

  async function sendMode(mode){
    try {
      await fetch("http://localhost:8324/robot-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode })
      });
      pollRobot();
    } catch (e) {}
  }

  document.getElementById("rb-auto").onclick = () => sendMode("AUTO");
  document.getElementById("rb-over").onclick = () => sendMode("OVERDRIVE");
  document.getElementById("rb-lock").onclick = () => sendMode("LOCK");

  document.getElementById("rb-mic").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { out.textContent = "VOICE API UNAVAILABLE"; return; }
    const rec = new SR();
    rec.lang = "en-US";
    document.getElementById("rb-mic").textContent = "...";
    rec.onresult = (ev) => {
      const cmd = ev.results.item(0).item(0).transcript.toUpperCase();
      if (cmd.includes("OVERDRIVE")) sendMode("OVERDRIVE");
      else if (cmd.includes("LOCK")) sendMode("LOCK");
      else if (cmd.includes("AUTO")) sendMode("AUTO");
    };
    rec.onend = () => { document.getElementById("rb-mic").textContent = "MIC"; };
    rec.start();
  };

  async function pollRobot(){
    try {
      const r = await fetch("http://localhost:8324/robot-telemetry");
      const d = await r.json();
      const modes = Array.of("AUTO", "OVERDRIVE", "LOCK");
      const activeMode = modes.includes(d.control.mode) ? d.control.mode : "AUTO";
      const col = activeMode === "OVERDRIVE" ? "#ffdd66" : (activeMode === "LOCK" ? "#ff4466" : "#00ff88");
      out.innerHTML = `GAIN: <b>${d.actuator_gain}x</b> | MODE: <b style="color:${col}">${activeMode}</b><br>CORE: <b>${d.limbs.core_reactor}%</b> | RAM: <b>${d.system.ram_pct}%</b>`;
    } catch (e) {
      out.textContent = "PORT 8324 STANDBY";
    }
  }
  pollRobot();
  setInterval(pollRobot, 3000);
})();