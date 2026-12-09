(function () {
  if (window.__ASTRA_V159_ACTIVE) return;
  window.__ASTRA_V159_ACTIVE = true;

  function mountViewButton() {
    const row = document.getElementById("v157-guard-row");
    if (!row || document.getElementById("btn-v159-view")) return;

    const btn = document.createElement("button");
    btn.id = "btn-v159-view";
    btn.textContent = "VIEW RPT";
    btn.style.cssText = "background:#102238;color:#9efcff;border:1px solid #00d4ff;font:8.5px monospace;padding:1px 5px;border-radius:3px;margin-left:3px;";
    btn.addEventListener("click", openReportModal);
    row.appendChild(btn);
  }

  async function openReportModal() {
    let modal = document.getElementById("astra-v159-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "astra-v159-modal";
      modal.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(92vw,460px);max-height:72vh;z-index:10020;background:rgba(3,10,20,0.97);border:1px solid #00ffa6;color:#d6fff0;font:10px monospace;padding:10px;border-radius:8px;box-shadow:0 0 24px rgba(0,255,166,0.35);display:flex;flex-direction:column;";
      modal.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-bottom:1px solid rgba(0,255,166,0.3);padding-bottom:4px;'><b id='v159-modal-title'>AUDIT REPORT</b><button id='v159-modal-close' style='background:#2b0909;color:#ff9494;border:1px solid #ff5252;font:9px monospace;padding:1px 6px;border-radius:4px;'>CLOSE</button></div><pre id='v159-modal-body' style='margin:0;overflow:auto;white-space:pre-wrap;line-height:1.4;color:#bff8ff;'>LOADING...</pre>";
      document.body.appendChild(modal);
      document.getElementById("v159-modal-close").addEventListener("click", function () {
        modal.style.display = "none";
      });
    }
    modal.style.display = "flex";
    const titleEl = document.getElementById("v159-modal-title");
    const bodyEl = document.getElementById("v159-modal-body");
    try {
      const res = await fetch("http://localhost:8321/api/read_report");
      const d = await res.json();
      titleEl.textContent = (d.filename || "REPORT") + " (" + (d.total_reports || 1) + " ARCHIVED)";
      bodyEl.textContent = d.content || "EMPTY REPORT";
    } catch (e) {
      bodyEl.textContent = "ERR LOADING REPORT: " + String(e);
    }
  }

  setInterval(mountViewButton, 1000);
  mountViewButton();
})();
