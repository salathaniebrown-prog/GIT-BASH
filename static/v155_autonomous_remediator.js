(function () {
  if (window.__ASTRA_V155_ACTIVE) return;
  window.__ASTRA_V155_ACTIVE = true;

  function enforceZeroOverlap() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    const dock = document.getElementById("astra-v154-dock");
    if (rpc) {
      rpc.style.top = "44px";
      rpc.style.left = "58%";
      rpc.style.width = "min(62vw, 370px)";
      rpc.style.zIndex = "10004";
      const r = rpc.getBoundingClientRect();
      if (dock && r.height > 15) {
        dock.style.top = Math.round(r.bottom + 5) + "px";
        dock.style.left = "58%";
        dock.style.width = "min(62vw, 370px)";
        dock.style.zIndex = "10005";
      }
    }
  }

  function mountRemediateBar() {
    const dock = document.getElementById("astra-v154-dock");
    if (!dock || document.getElementById("v155-rem-row")) return;

    const row = document.createElement("div");
    row.id = "v155-rem-row";
    row.style.cssText = "margin-top:3px;padding-top:3px;border-top:1px solid rgba(0,229,255,0.25);display:flex;justify-content:space-between;align-items:center;color:#ffdca8;";

    const txt = document.createElement("span");
    txt.id = "v155-rem-txt";
    txt.textContent = "AUTO-REMEDIATE: ARMED";

    const btn = document.createElement("button");
    btn.textContent = "TEST HEAL LOOP";
    btn.style.cssText = "background:#2b1504;color:#ffc470;border:1px solid #ff9d00;font:8.5px monospace;padding:1px 5px;border-radius:3px;";
    btn.addEventListener("click", function () { pollRemediate(true); });

    row.appendChild(txt);
    row.appendChild(btn);
    dock.appendChild(row);
  }

  async function pollRemediate(forceRun) {
    enforceZeroOverlap();
    mountRemediateBar();
    const txt = document.getElementById("v155-rem-txt");
    if (!txt) return;
    try {
      const url = forceRun ? "http://localhost:8321/api/auto_remediate?force=1" : "http://localhost:8321/api/auto_remediate";
      const res = await fetch(url);
      const d = await res.json();
      const act = (d.actions_taken || Array.of()).join("+");
      txt.textContent = "LOOP [" + d.sigma + "σ]: " + act;
      txt.style.color = d.anomaly_active ? "#ffae52" : "#8cffc7";
    } catch (e) {}
  }

  setInterval(enforceZeroOverlap, 250);
  setInterval(function () { pollRemediate(false); }, 3500);
  enforceZeroOverlap();
})();
