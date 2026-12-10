(function(){
  const box = document.createElement("div");
  box.id = "giant-robot-mini-hud";
  box.style.cssText = "position:fixed;top:405px;left:10px;z-index:99997;background:rgba(3,9,18,0.92);border:1px solid #00f0ff;border-radius:6px;padding:6px 9px;font-family:monospace;font-size:9px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.3);width:235px;";
  box.innerHTML = "<b>GIANT ROBOT // 8324</b><div id=\"robot-hud-out\" style=\"margin-top:3px;color:#e6ffff;line-height:1.4;\">LINKING 8324...</div>";
  document.body.appendChild(box);

  const out = document.getElementById("robot-hud-out");
  async function pollRobot(){
    try {
      const r = await fetch("http://localhost:8324/robot-telemetry");
      const d = await r.json();
      const modes = Array.of("AUTO", "OVERDRIVE", "LOCK");
      const activeMode = modes.includes(d.control.mode) ? d.control.mode : "AUTO";
      const col = activeMode === "OVERDRIVE" ? "#ffdd66" : (activeMode === "LOCK" ? "#ff4466" : "#00ff88");
      out.innerHTML = `GAIN: <b>${d.actuator_gain}x</b> | MODE: <b style="color:${col}">${activeMode}</b><br>CORE: <b>${d.limbs.core_reactor}%</b> | RAM: <b>${d.system.ram_pct}%</b><br><a href="http://localhost:8324/" target="_blank" style="color:#00ff88;text-decoration:none;">[OPEN 3D COCKPIT :8324]</a>`;
    } catch (e) {
      out.textContent = "PORT 8324 STANDBY";
    }
  }
  pollRobot();
  setInterval(pollRobot, 3500);
})();