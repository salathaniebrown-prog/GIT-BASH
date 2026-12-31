(function () {
  if (window.__ASTRA_V168_ACTIVE) return;
  window.__ASTRA_V168_ACTIVE = true;

  function mountLabRow() {
    const dock = document.getElementById("astra-v154-dock");
    if (!dock || document.getElementById("v168-lab-row")) return;

    const row = document.createElement("div");
    row.id = "v168-lab-row";
    row.style.cssText = "margin-top:3px;padding-top:3px;border-top:1px solid rgba(118,185,0,0.35);display:flex;justify-content:space-between;align-items:center;font:9px monospace;color:#d6ff99;";

    const lbl = document.createElement("span");
    lbl.id = "v168-lab-txt";
    lbl.textContent = "1.RL POLICY // SYNCING... | 2.USD: READY";

    const expBtn = document.createElement("button");
    expBtn.id = "v168-usd-btn";
    expBtn.textContent = "USD EXP";
    expBtn.style.cssText = "background:#1c3306;color:#ccff88;border:1px solid #88d600;font:8px monospace;padding:1px 5px;border-radius:3px;margin-left:4px;";
    expBtn.addEventListener("click", function () {
      pollIsaacLab(true);
    });

    row.appendChild(lbl);
    row.appendChild(expBtn);
    dock.appendChild(row);
  }

  async function pollIsaacLab(doExport) {
    mountLabRow();
    const lbl = document.getElementById("v168-lab-txt");
    const btn = document.getElementById("v168-usd-btn");
    if (!lbl) return;
    if (doExport && btn) btn.textContent = "SAVING";
    try {
      const url = doExport
        ? "http://localhost:8321/api/isaac_lab?export=1"
        : "http://localhost:8321/api/isaac_lab";
      const res = await fetch(url);
      const d = await res.json();
      const rl = d.rl || {};
      const usd = d.usd_export || {};
      const usdTag = usd.exported ? usd.filename : ("STAGES:" + (usd.total_stages || 0));
      lbl.textContent = "RL[#" + rl.iteration + "] R:" + rl.mean_reward + " L:" + rl.policy_loss + " | USD:" + usdTag;
      if (doExport && btn) {
        btn.textContent = "SAVED";
        setTimeout(function () { btn.textContent = "USD EXP"; }, 2200);
      }
    } catch (e) {
      lbl.textContent = "RL + USD // RECONNECTING";
    }
  }

  setInterval(function () { pollIsaacLab(false); }, 1600);
  pollIsaacLab(false);
})();
