(() => {
  if (window.__astraReflexV120) return;
  window.__astraReflexV120 = true;

  let reflexAuto = true;
  let episodes = 0;

  // 1. Mount CLOSED-LOOP VLA REFLEX controls inside EMBODIED SIM-TO-REAL
  const mountReflex = () => {
    const card = document.getElementById("astra-sim2real-v115");
    if (!card || document.getElementById("reflex-120-box")) return;

    const box = document.createElement("div");
    box.id = "reflex-120-box";
    box.style.cssText = "margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,215,64,0.35);font-size:8.5px;";
    box.innerHTML = `
      <div style="color:#ffd740;font-weight:bold;">CLOSED-LOOP VLA REFLEX // V120</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;margin-top:2px;">
        <span>LOOP STATUS</span><span id="rfx-st" style="color:#00e676;">TRACKING PEAKS</span>
        <span>EPISODES</span><span id="rfx-ep" style="color:#84ffff;">0 STABILIZED</span>
      </div>
      <div style="display:flex;gap:4px;margin-top:4px;">
        <button id="btn-rfx-tgl" style="flex:1;padding:2px;background:rgba(255,215,64,0.2);border:1px solid #ffd740;color:#ffe57f;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">REFLEX: AUTO</button>
        <button id="btn-rfx-step" style="flex:1;padding:2px;background:rgba(0,229,255,0.2);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;">LOCK PEAK</button>
      </div>
    `;
    card.appendChild(box);

    document.getElementById("btn-rfx-tgl").onclick = (e) => {
      reflexAuto = !reflexAuto;
      e.target.textContent = reflexAuto ? "REFLEX: AUTO" : "REFLEX: MANUAL";
      document.getElementById("rfx-st").textContent = reflexAuto ? "TRACKING PEAKS" : "MANUAL HOLD";
      document.getElementById("rfx-st").style.color = reflexAuto ? "#00e676" : "#ffab40";
    };

    document.getElementById("btn-rfx-step").onclick = () => runReflexCycle(true);
  };

  // 2. Closed-Loop Perception -> OpenVLA 7-DoF Action -> Terrain Stabilization
  async function runReflexCycle(force) {
    if (!reflexAuto && !force) return;
    const cmds = Array.of(
      "stabilize thermal ridge alpha",
      "grasp high-load anomaly node",
      "align orbital telemetry vector",
      "release damped terrain sector"
    );
    const pick = cmds.at(episodes % cmds.length);
    try {
      const r = await fetch("/api/vla-action?cmd=" + encodeURIComponent(pick));
      if (r.ok) {
        episodes++;
        const epEl = document.getElementById("rfx-ep");
        if (epEl) epEl.textContent = `${episodes} STABILIZED`;
        const stEl = document.getElementById("rfx-st");
        if (stEl) stEl.textContent = "LOCKED -> DAMPED";
      }
    } catch (_) {}
  }

  setTimeout(mountReflex, 1000);
  setInterval(mountReflex, 2500);
  setInterval(() => runReflexCycle(false), 6000);
})();
