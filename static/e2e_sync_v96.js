(() => {
  if (window.__astraSyncV97) return;
  window.__astraSyncV97 = true;

  async function refreshSync() {
    const spine = document.getElementById("astra-spine-v95");
    if (spine && !document.getElementById("sp-e2e-row")) {
      const grid = spine.querySelector("div:nth-child(2)");
      if (grid) {
        const lbl = document.createElement("span");
        lbl.id = "sp-e2e-row";
        lbl.textContent = "E2E API SYNC";
        const val = document.createElement("span");
        val.id = "sp-e2e-val";
        val.style.color = "#00e676";
        val.textContent = "SYNCING...";
        grid.appendChild(lbl);
        grid.appendChild(val);
      }
    }

    try {
      const r = await fetch("/.json_vault/api_sync_state.json?t=" + Date.now());
      if (r.ok) {
        const d = await r.json();
        const valEl = document.getElementById("sp-e2e-val");
        if (valEl) {
          valEl.textContent = `${d.online}/${d.total} (${d.avg_ms}ms)`;
          valEl.style.color = d.online === d.total ? "#00e676" : "#ffab40";
        }
        const nEl = document.getElementById("th-net");
        if (nEl && d.jsons) {
          nEl.textContent = nEl.textContent.replace(/\b(0|NaN)\s+JSON/, `${d.jsons} JSON`);
        }
      }
    } catch (_) {
      const jBadge = Array.from(document.querySelectorAll("div,span,button")).find(e => /^JSONS\s+\d+/.test(e.textContent.trim()));
      const nEl = document.getElementById("th-net");
      if (nEl && jBadge) {
        const cnt = jBadge.textContent.trim().replace("JSONS ", "");
        nEl.textContent = nEl.textContent.replace(/\b(0|NaN)\s+JSON/, `${cnt} JSON`);
      }
    }
  }

  refreshSync();
  setInterval(refreshSync, 5000);
})();
