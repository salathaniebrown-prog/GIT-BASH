(function(){
  const box = document.createElement("div");
  box.id = "giant-robot-mini-hud";
  box.style.cssText = "position:fixed;top:405px;left:10px;z-index:99997;background:rgba(3,9,18,0.94);border:1px solid #00f0ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.35);width:235px;";
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><b>GIANT ROBOT // 8324</b><div><button id="rb-tts" style="background:#091d36;color:#00ff88;border:1px solid #00ff88;border-radius:3px;font-size:8px;padding:1px 4px;font-family:monospace;cursor:pointer;margin-right:4px;">TTS:ON</button><a href="http://127.0.0.1:8321/" target="_blank" style="color:#00ff88;text-decoration:none;">[3D &nearr;]</a></div></div><div id="rb-mini-3d" style="width:100%;height:96px;margin-top:5px;border:1px solid #12324a;border-radius:4px;background:radial-gradient(circle,#0a192f 0%,#02050a 100%);overflow:hidden;touch-action:none;cursor:grab;"></div><div id="robot-hud-out" style="margin:4px 0;color:#e6ffff;line-height:1.4;">LINKING 8324...</div><div id="robot-voice-log" style="color:#88d8e6;font-size:8px;min-height:11px;">VOICE: READY</div><div style="display:flex;gap:4px;margin-top:5px;"><button id="rb-auto" style="flex:1;background:#091d36;color:#00ff88;border:1px solid #00ff88;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;">AUTO</button><button id="rb-over" style="flex:1;background:#091d36;color:#ffdd66;border:1px solid #ffdd66;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;">OVERDRIVE</button><button id="rb-lock" style="flex:1;background:#091d36;color:#ff4466;border:1px solid #ff4466;border-radius:3px;font-size:8px;padding:3px 0;font-family:monospace;">LOCK</button><button id="rb-mic" style="background:#091d36;color:#00f0ff;border:1px solid #00f0ff;border-radius:3px;font-size:8px;padding:3px 6px;font-family:monospace;">MIC</button></div>`;
  document.body.appendChild(box);
  let ttsOn = true, liveGain = 1.0, coreHex = 0x00ff88;
  let lastState = { manual_gain: 1.0, rot_speed: 0.015, mode: "AUTO" };
  function initMini3D(){
    const T = window.THREE, view = document.getElementById("rb-mini-3d");
    if (!T || !view) return;
    const w = view.clientWidth || 217, h = view.clientHeight || 96;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, w / h, 0.1, 50);
    cam.position.set(0, 0.9, 5.4);
    const ren = new T.WebGLRenderer({ antialias: true, alpha: true });
    ren.setSize(w, h); view.appendChild(ren.domElement);
    const wMat = new T.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true });
    const cMat = new T.MeshBasicMaterial({ color: coreHex });
    const bot = new T.Group();
    const mk = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); bot.add(o); return o; };
    mk(new T.BoxGeometry(0.8, 0.6, 0.7), wMat, 0, 1.85, 0);
    mk(new T.BoxGeometry(0.6, 0.15, 0.74), cMat, 0, 1.88, 0);
    mk(new T.BoxGeometry(1.55, 1.55, 0.95), wMat, 0, 0.7, 0);
    const core = mk(new T.OctahedronGeometry(0.36, 1), cMat, 0, 0.75, 0.45);
    const lArm = mk(new T.BoxGeometry(0.42, 1.35, 0.45), wMat, -1.1, 0.7, 0);
    const rArm = mk(new T.BoxGeometry(0.42, 1.35, 0.45), wMat, 1.1, 0.7, 0);
    mk(new T.BoxGeometry(0.5, 1.4, 0.55), wMat, -0.42, -0.85, 0);
    mk(new T.BoxGeometry(0.5, 1.4, 0.55), wMat, 0.42, -0.85, 0);
    scene.add(bot);
    let drag = false, px = 0, py = 0, tick = 0;
    const go = (x, y) => { drag = true; px = x; py = y; };
    const mv = (x, y) => { if (!drag) return; bot.rotation.y += (x - px) * 0.018; bot.rotation.x = Math.max(-1.1, Math.min(1.1, bot.rotation.x + (y - py) * 0.015)); px = x; py = y; };
    view.addEventListener("touchstart", e => { const p = e.touches.item(0); if (p) go(p.clientX, p.clientY); }, { passive: true });
    view.addEventListener("touchmove", e => { const p = e.touches.item(0); if (p) mv(p.clientX, p.clientY); }, { passive: true });
    view.addEventListener("touchend", () => drag = false);
    view.addEventListener("dblclick", () => { bot.rotation.x = 0; bot.rotation.y = 0; });
    view.addEventListener("mousedown", e => go(e.clientX, e.clientY));
    window.addEventListener("mousemove", e => mv(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => drag = false);
    (function loop(){
      requestAnimationFrame(loop); tick += 0.05; cMat.color.setHex(coreHex);
      if (!drag) bot.rotation.y += (lastState.rot_speed ?? 0.015);
      core.rotation.y -= 0.04 * liveGain;
      const s = 1 + Math.sin(tick * liveGain) * 0.14; core.scale.set(s, s, s);
      lArm.rotation.x = lastState.mode === "LOCK" ? 0 : Math.sin(tick) * 0.25 * liveGain;
      rArm.rotation.x = lastState.mode === "LOCK" ? 0 : -Math.sin(tick) * 0.25 * liveGain;
      ren.render(scene, cam);
    })();
  }
  if (window.THREE) initMini3D(); else { const s = document.createElement("script"); s.src = "/static/three.min.js"; s.onload = initMini3D; document.head.appendChild(s); }
  const out = document.getElementById("robot-hud-out"), vlog = document.getElementById("robot-voice-log"), ttsBtn = document.getElementById("rb-tts");
  const say = m => { if (!ttsOn || !("speechSynthesis" in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(m); u.rate = 1.08; speechSynthesis.speak(u); };
  ttsBtn.onclick = () => { ttsOn = !ttsOn; ttsBtn.textContent = ttsOn ? "TTS:ON" : "TTS:OFF"; ttsBtn.style.color = ttsOn ? "#00ff88" : "#ff4466"; };
  async function sendCmd(p, msg){
    try { await fetch("http://127.0.0.1:8321/robot-command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }); if (msg) say(msg); poll(); } catch (e) { say("Port 8321 offline"); }
  }
  document.getElementById("rb-auto").onclick = () => sendCmd({ mode: "AUTO" }, "Auto mode");
  document.getElementById("rb-over").onclick = () => sendCmd({ mode: "OVERDRIVE" }, "Overdrive engaged");
  document.getElementById("rb-lock").onclick = () => sendCmd({ mode: "LOCK" }, "Actuators locked");
  document.getElementById("rb-mic").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { vlog.textContent = "VOICE: N/A"; return; }
    const rec = new SR(); rec.lang = "en-US"; vlog.textContent = "LISTENING...";
    rec.onresult = ev => {
      const c = ev.results.item(0).item(0).transcript.toUpperCase(); vlog.textContent = "HEARD: " + c;
      const p = {}, n = Array.of();
      if (c.includes("OVERDRIVE")) { p.mode = "OVERDRIVE"; n.push("Overdrive"); }
      if (c.includes("LOCK") || c.includes("FREEZE")) { p.mode = "LOCK"; n.push("Locked"); }
      if (c.includes("AUTO") || c.includes("RESET")) { p.mode = "AUTO"; p.manual_gain = 1.0; p.rot_speed = 0.015; n.push("Reset to auto"); }
      if (c.includes("SPIN FAST")) { p.rot_speed = 0.065; n.push("Max spin"); }
      if (c.includes("HALT") || c.includes("STOP")) { p.rot_speed = 0; n.push("Rotation halted"); }
      if (c.includes("BOOST GAIN")) { p.manual_gain = Math.min(3.0, Number((lastState.manual_gain + 0.5).toFixed(1))); n.push("Gain " + p.manual_gain + "x"); }
      if (c.includes("LOWER GAIN")) { p.manual_gain = Math.max(0.2, Number((lastState.manual_gain - 0.5).toFixed(1))); n.push("Gain " + p.manual_gain + "x"); }
      if (Object.keys(p).length) sendCmd(p, n.join(". ")); else say("Unknown command");
    };
    rec.start();
  };
  async function poll(){
    try {
      const d = await (await fetch("http://127.0.0.1:8321/robot-telemetry")).json();
      lastState = d.control || lastState; liveGain = d.actuator_gain || 1.0;
      const stab = d.limbs.core_reactor; coreHex = stab >= 78 ? 0x00ff88 : (stab >= 55 ? 0xffdd66 : 0xff4466);
      const col = lastState.mode === "OVERDRIVE" ? "#ffdd66" : (lastState.mode === "LOCK" ? "#ff4466" : "#00ff88");
      out.innerHTML = `GAIN: <b>${d.actuator_gain}x</b> | SPIN: <b>${lastState.rot_speed}</b> | <b style="color:${col}">${lastState.mode}</b><br>CORE: <b>${stab}%</b> | RAM: <b>${d.system.ram_pct}%</b>`;
    } catch (e) { out.textContent = "PORT 8321 STANDBY"; }
  }
  poll(); setInterval(poll, 3000);
})();
