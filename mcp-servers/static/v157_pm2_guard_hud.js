(function () {
  if (window.__ASTRA_V157_ACTIVE) return;
  window.__ASTRA_V157_ACTIVE = true;

  function mountGuardStrip() {
    const dock = document.getElementById("astra-v154-dock");
    if (!dock || document.getElementById("v157-guard-row")) return;

    const row = document.createElement("div");
    row.id = "v157-guard-row";
    row.style.cssText = "margin-top:3px;padding-top:3px;border-top:1px solid rgba(0,229,255,0.22);display:flex;justify-content:space-between;align-items:center;font:9px monospace;color:#9efcff;";

    const lbl = document.createElement("span");
    lbl.id = "v157-guard-txt";
    lbl.textContent = "PM2 + AEGIS-PRIME // VERIFYING...";

    const pingBtn = document.createElement("button");
    pingBtn.textContent = "PING 5-PORT";
    pingBtn.style.cssText = "background:#072438;color:#7cf7ff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 5px;border-radius:3px;";
    pingBtn.addEventListener("click", checkGuard);

    row.appendChild(lbl);
    row.appendChild(pingBtn);
    dock.appendChild(row);
  }

  async function checkGuard() {
    mountGuardStrip();
    const lbl = document.getElementById("v157-guard-txt");
    if (!lbl) return;
    try {
      const res = await fetch("http://localhost:8321/api/cluster_mesh");
      const d = await res.json();
      lbl.textContent = "SUPERVISOR: PM2+AEGIS LIVE | NODES: " + (d.cluster_online || "3/5");
      lbl.style.color = "#6bffb8";
    } catch (e) {
      lbl.textContent = "SUPERVISOR: RECOVERING...";
      lbl.style.color = "#ffae52";
    }
  }

  setInterval(checkGuard, 4000);
  checkGuard();
})();
