(function () {
  if (window.__ASTRA_V158_ACTIVE) return;
  window.__ASTRA_V158_ACTIVE = true;

  function mountExportBtn() {
    const row = document.getElementById("v157-guard-row");
    if (!row || document.getElementById("btn-v158-export")) return;

    const btn = document.createElement("button");
    btn.id = "btn-v158-export";
    btn.textContent = "EXPORT RPT";
    btn.style.cssText = "background:#1e1035;color:#dbbfff;border:1px solid #9d6bff;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-left:4px;";
    btn.addEventListener("click", async function () {
      const lbl = document.getElementById("v157-guard-txt");
      btn.textContent = "SAVING...";
      try {
        const res = await fetch("http://localhost:8321/api/export_report");
        const d = await res.json();
        btn.textContent = "SAVED";
        if (lbl) lbl.textContent = "REPORT: " + (d.filename || "OK") + " (BLK #" + (d.vault_blocks || 0) + ")";
        setTimeout(function () { btn.textContent = "EXPORT RPT"; }, 3000);
      } catch (e) {
        btn.textContent = "ERR";
      }
    });
    row.appendChild(btn);
  }

  setInterval(mountExportBtn, 1000);
  mountExportBtn();
})();
