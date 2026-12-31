(function () {
  if (window.__ASTRA_V190_ACTIVE) return;
  window.__ASTRA_V190_ACTIVE = true;

  let testMode = false;

  function mountHud() {
    if (document.getElementById("astra-v190-bar")) return;
    const bar = document.createElement("div");
    bar.id = "astra-v190-bar";
    bar.style.cssText = [
      "position:fixed",
      "bottom:10px",
      "left:10px",
      "z-index:9999",
      "background:rgba(8,14,24,0.82)",
      "border:1px solid rgba(0,240,255,0.35)",
      "border-radius:6px",
      "padding:6px 10px",
      "font-family:monospace",
      "font-size:11px",
      "color:#aef6ff",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "backdrop-filter:blur(4px)"
    ].join(";");

    const statusSpan = document.createElement("span");
    statusSpan.id = "astra-v190-status";
    statusSpan.textContent = "VAULT: SYNCING | V190 READY";

    const btn = document.createElement("button");
    btn.textContent = "PULSE BEACON";
    btn.style.cssText = [
      "background:#162436",
      "color:#00f0ff",
      "border:1px solid #00f0ff",
      "border-radius:4px",
      "padding:2px 6px",
      "font-family:monospace",
      "font-size:10px",
      "cursor:pointer"
    ].join(";");

    btn.onclick = function () {
      testMode = !testMode;
      window.ASTRA_TELEMETRY = window.ASTRA_TELEMETRY || {};
      window.ASTRA_TELEMETRY.anomaly_alert = testMode;
      window.ASTRA_TELEMETRY.anomaly_score = testMode ? 4.2 : 0.1;
      btn.style.background = testMode ? "#ff2a55" : "#162436";
      btn.style.color = testMode ? "#ffffff" : "#00f0ff";
      btn.textContent = testMode ? "BEACON ACTIVE" : "PULSE BEACON";
    };

    bar.appendChild(statusSpan);
    bar.appendChild(btn);
    document.body.appendChild(bar);
  }

  function refreshTicker() {
    const el = document.getElementById("astra-v190-status");
    if (!el) return;
    const tel = window.ASTRA_TELEMETRY || {};
    const hash = (tel.vault_hash || "SHA256:WAL-OK").slice(0, 18);
    const score = Number(tel.anomaly_score || 0).toFixed(2);
    const state = (tel.anomaly_alert || Number(score) > 2.5) ? "ALERT" : "NOMINAL";
    el.textContent = "VAULT " + hash + " | MD:" + score + " [" + state + "]";
  }

  window.ASTRA_V190 = {
    refresh: refreshTicker
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountHud);
  } else {
    mountHud();
  }
  setInterval(refreshTicker, 1000);
})();
