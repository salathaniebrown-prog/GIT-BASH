(function () {
  if (window.__ASTRA_V139_ACTIVE) return;
  window.__ASTRA_V139_ACTIVE = true;

  let swarmStatus = "SYNCING";
  let lastCmdResult = "READY";

  const hud = document.createElement("div");
  hud.id = "astra-v139-hud";
  hud.style.cssText = "position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:10000;background:rgba(5,14,24,0.92);border:1px solid #00f0ff;color:#aefbff;font:10px monospace;padding:5px 12px;border-radius:6px;pointer-events:none;white-space:pre;text-align:center;box-shadow:0 0 14px rgba(0,240,255,0.25);";
  hud.textContent = "V139 // RESTORING TELEMETRY STACK...";
  document.body.appendChild(hud);

  function hideLegacyDuplicates() {
    const d1 = document.getElementById("astra-v136-tf-hud");
    const d2 = document.getElementById("astra-v137-status");
    if (d1) d1.style.display = "none";
    if (d2) d2.style.display = "none";
  }

  async function runAstraCommand(raw) {
    const cmd = String(raw || "").trim().toLowerCase();
    if (!cmd) return;
    if (cmd.includes("heal")) {
      try {
        await fetch("http://localhost:8321/api/heal", { method: "POST" });
        lastCmdResult = "HEAL EXECUTED";
      } catch (e) {
        await fetch("http://localhost:8321/api/heal").catch(function () {});
        lastCmdResult = "HEAL PULSE SENT";
      }
    } else if (cmd.includes("focus") || cmd.includes("g1") || cmd.includes("h1")) {
      const sc = window.__ASTRA_SCENE || window.scene;
      if (sc && sc.rotation) sc.rotation.y += 0.45;
      lastCmdResult = "RIG FOCUSED";
    } else if (cmd.includes("restore") || cmd.includes("lbl")) {
      const nodes = Array.from(document.querySelectorAll("span, div"));
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes.at(i);
        if (el && el.style && el.style.opacity === "0.22") el.style.opacity = "0.95";
      }
      lastCmdResult = "PANELS & LABELS RESTORED";
    } else {
      lastCmdResult = "CMD: " + cmd.slice(0, 24).toUpperCase();
    }
    refreshUnifiedHud();
  }

  function bindOrchestratorInput() {
    const inputs = Array.from(document.querySelectorAll("input"));
    for (let i = 0; i < inputs.length; i++) {
      const inp = inputs.at(i);
      if (inp && (inp.placeholder || "").toLowerCase().includes("astra") && !inp.dataset.v139Bound) {
        inp.dataset.v139Bound = "1";
        inp.addEventListener("keydown", function (e) {
          if (e.key === "Enter") runAstraCommand(inp.value);
        });
      }
    }
    const btns = Array.from(document.querySelectorAll("button"));
    for (let j = 0; j < btns.length; j++) {
      const b = btns.at(j);
      if (b && (b.textContent || "").trim() === "RUN" && !b.dataset.v139Bound) {
        b.dataset.v139Bound = "1";
        b.addEventListener("click", function () {
          const box = document.querySelector("input[data-v139-bound='1']");
          if (box) runAstraCommand(box.value);
        });
      }
    }
  }

  async function refreshUnifiedHud() {
    hideLegacyDuplicates();
    bindOrchestratorInput();
    try {
      const rTf = await fetch("http://localhost:8321/api/ros2_tf_live");
      const tf = await rTf.json();
      const rSw = await fetch("http://localhost:8321/api/swarm_ros2_sync");
      const sw = await rSw.json();
      swarmStatus = sw.swarm_consensus + " (WS8322:" + (sw.ws_8322 ? "ON" : "OFF") + ")";
      hud.innerText = Array.of(
        "V139 // SWARM: " + swarmStatus + " | MCP-8310: " + (tf.mcp_8310 ? "ON" : "OFF"),
        "TCP: " + tf.gripper_aperture + "m | TORQ: " + tf.torq_nm + "Nm | LOAD: " + tf.cpu_load,
        "ORCHESTRATOR: " + lastCmdResult
      ).join("\n");
    } catch (e) {
      hud.innerText = "V139 // SYNCING LOCALHOST:8321";
    }
  }

  setInterval(refreshUnifiedHud, 1300);
  refreshUnifiedHud();
})();
