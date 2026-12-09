(function () {
  if (window.__ASTRA_V205_ACTIVE) return;
  window.__ASTRA_V205_ACTIVE = true;

  function fireZeroTwist() {
    fetch("http://localhost:8310/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "ros2.publish_twist",
        params: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, estop: true }
      })
    }).catch(function () {});
  }

  async function saveMission(btn) {
    const q = window.ASTRA_WP_QUEUE || Array.of();
    btn.textContent = "SAVING...";
    try {
      const res = await fetch("http://localhost:8321/api/save?path=astra_mission_waypoints.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waypoints: q, saved_at: Date.now() })
      });
      btn.textContent = res.ok ? "SAVED!" : "ERR";
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = "SAVE WP"; }, 1600);
  }

  async function loadMission(btn) {
    btn.textContent = "LOADING...";
    try {
      const res = await fetch("http://localhost:8321/api/get?path=astra_mission_waypoints.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.waypoints) ? data.waypoints : Array.of();
        const q = window.ASTRA_WP_QUEUE = window.ASTRA_WP_QUEUE || Array.of();
        q.length = 0;
        list.forEach(function (pt) { q.push(pt); });
        const clr = document.getElementById("astra-v203-clear");
        if (clr) clr.textContent = "CLEAR WP (" + q.length + ")";
        btn.textContent = "LOADED (" + q.length + ")";
      } else {
        btn.textContent = "NONE";
      }
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = "LOAD WP"; }, 1600);
  }

  function attachBtns() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v205-save")) return;
    const css = "background:#102232;color:#7cf5ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const sBtn = document.createElement("button");
    sBtn.id = "astra-v205-save";
    sBtn.textContent = "SAVE WP";
    sBtn.style.cssText = css;
    sBtn.onclick = function () { saveMission(sBtn); };

    const lBtn = document.createElement("button");
    lBtn.id = "astra-v205-load";
    lBtn.textContent = "LOAD WP";
    lBtn.style.cssText = css;
    lBtn.onclick = function () { loadMission(lBtn); };

    bar.appendChild(sBtn);
    bar.appendChild(lBtn);
  }

  setInterval(function () {
    const runBtn = document.getElementById("astra-v204-run");
    const tel = window.ASTRA_TELEMETRY || {};
    const hazard = tel.anomaly_alert === true || Number(tel.anomaly_score || 0) > 2.5;
    if (runBtn && runBtn.textContent === "STOP PATH" && hazard) {
      runBtn.click();
      runBtn.textContent = "E-STOP!";
      runBtn.style.background = "#ff2a55";
      runBtn.style.color = "#ffffff";
      fireZeroTwist();
    }
  }, 400);

  setInterval(attachBtns, 800);
})();
