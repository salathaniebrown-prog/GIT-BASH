(function () {
  if (window.__ASTRA_V210_ACTIVE) return;
  window.__ASTRA_V210_ACTIVE = true;

  let padEl = null;

  function sendTwist(lx, az) {
    fetch("http://localhost:8310/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "ros2.publish_twist",
        params: { linear: { x: lx, y: 0, z: 0 }, angular: { x: 0, y: 0, z: az } }
      })
    }).catch(function () {});
  }

  function buildPad() {
    if (padEl) return;
    padEl = document.createElement("div");
    padEl.id = "astra-v210-pad";
    padEl.style.cssText = "position:fixed;bottom:54px;right:12px;z-index:10000;background:rgba(8,14,24,0.92);border:1px solid #00f0ff;border-radius:8px;padding:8px;font-family:monospace;display:none;grid-template-columns:repeat(3,44px);gap:4px";

    const cells = Array.of(
      { lbl: "", lx: 0, az: 0 },
      { lbl: "FWD", lx: 0.6, az: 0 },
      { lbl: "", lx: 0, az: 0 },
      { lbl: "LEFT", lx: 0, az: 0.9 },
      { lbl: "STOP", lx: 0, az: 0 },
      { lbl: "RIGHT", lx: 0, az: -0.9 },
      { lbl: "", lx: 0, az: 0 },
      { lbl: "REV", lx: -0.4, az: 0 },
      { lbl: "", lx: 0, az: 0 }
    );

    cells.forEach(function (c) {
      const b = document.createElement("button");
      b.textContent = c.lbl;
      if (!c.lbl) {
        b.style.cssText = "visibility:hidden";
      } else {
        const isStop = c.lbl === "STOP";
        b.style.cssText = "background:" + (isStop ? "#3a101a" : "#102232") + ";color:" + (isStop ? "#ff2a55" : "#00f0ff") + ";border:1px solid " + (isStop ? "#ff2a55" : "#00f0ff") + ";border-radius:4px;padding:8px 0;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer";
        b.onclick = function () { sendTwist(c.lx, c.az); };
      }
      padEl.appendChild(b);
    });
    document.body.appendChild(padEl);
  }

  async function sealMission(btn) {
    const orig = btn.textContent;
    btn.textContent = "SEALING...";
    const q = window.ASTRA_WP_QUEUE || Array.of();
    try {
      await fetch("http://localhost:8310/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.append",
          params: { event: "ASTRA_MISSION_SEAL", waypoints: q.length, ts: Date.now() }
        })
      });
      btn.textContent = "SEALED!";
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = orig; }, 1600);
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v210-teleop")) return;
    const css = "background:#102232;color:#00f0ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const tBtn = document.createElement("button");
    tBtn.id = "astra-v210-teleop";
    tBtn.textContent = "TELEOP";
    tBtn.style.cssText = css;
    tBtn.onclick = function () {
      buildPad();
      padEl.style.display = padEl.style.display === "none" ? "grid" : "none";
    };

    const sBtn = document.createElement("button");
    sBtn.id = "astra-v210-seal";
    sBtn.textContent = "SEAL MISSION";
    sBtn.style.cssText = css;
    sBtn.onclick = function () { sealMission(sBtn); };

    bar.appendChild(tBtn);
    bar.appendChild(sBtn);
  }

  setInterval(attachUi, 800);
})();
