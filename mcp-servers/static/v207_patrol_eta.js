(function () {
  if (window.__ASTRA_V207_ACTIVE) return;
  window.__ASTRA_V207_ACTIVE = true;

  let loopOn = false;
  let wasRunning = false;

  function calcStats() {
    const q = window.ASTRA_WP_QUEUE || Array.of();
    let dist = 0;
    let px = 0;
    let pz = 0;
    q.forEach(function (wp) {
      dist += Math.hypot((wp.x || 0) - px, (wp.z || 0) - pz);
      px = wp.x || 0;
      pz = wp.z || 0;
    });
    const eta = Math.round(dist / 0.45);
    const pill = document.getElementById("astra-v207-eta");
    if (pill) pill.textContent = "DIST:" + dist.toFixed(1) + "m ETA:" + eta + "s";
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v207-loop")) return;

    const pill = document.createElement("span");
    pill.id = "astra-v207-eta";
    pill.textContent = "DIST:0.0m ETA:0s";
    pill.style.cssText = "border:1px solid rgba(255,209,102,0.45);color:#ffd166;border-radius:4px;padding:1px 5px;font-size:10px";

    const btn = document.createElement("button");
    btn.id = "astra-v207-loop";
    btn.textContent = "LOOP: OFF";
    btn.style.cssText = "background:#2a2108;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    btn.onclick = function () {
      loopOn = !loopOn;
      btn.textContent = loopOn ? "LOOP: ON" : "LOOP: OFF";
      btn.style.background = loopOn ? "#ffd166" : "#2a2108";
      btn.style.color = loopOn ? "#1a1404" : "#ffd166";
    };

    bar.appendChild(pill);
    bar.appendChild(btn);
  }

  setInterval(function () {
    calcStats();
    const runBtn = document.getElementById("astra-v204-run");
    if (!runBtn) return;
    const isRunning = runBtn.textContent === "STOP PATH";
    const isEstop = runBtn.textContent === "E-STOP!";
    if (isEstop && loopOn) {
      loopOn = false;
      const lBtn = document.getElementById("astra-v207-loop");
      if (lBtn) {
        lBtn.textContent = "LOOP: OFF";
        lBtn.style.background = "#2a2108";
        lBtn.style.color = "#ffd166";
      }
    } else if (wasRunning && !isRunning && loopOn) {
      setTimeout(function () { runBtn.click(); }, 350);
    }
    wasRunning = isRunning;
  }, 400);

  setInterval(attachUi, 800);
})();
