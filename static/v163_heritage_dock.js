(function () {
  if (window.__ASTRA_V166_ACTIVE) return;
  window.__ASTRA_V166_ACTIVE = true;

  const dupStrip = document.getElementById("astra-v164-strip");
  if (dupStrip) dupStrip.remove();

  async function fillReportModal() {
    const modal = document.getElementById("astra-v159-modal");
    const bodyEl = document.getElementById("v159-modal-body");
    const titleEl = document.getElementById("v159-modal-title");
    if (!modal || !bodyEl || modal.style.display === "none") return;
    if (bodyEl.textContent === "LOADING...") {
      try {
        const res = await fetch("http://localhost:8321/api/read_report");
        const d = await res.json();
        if (titleEl) titleEl.textContent = (d.filename || "AUDIT REPORT") + " (" + (d.total_reports || 1) + ")";
        bodyEl.textContent = d.content || "NO REPORT CONTENT";
      } catch (e) {
        bodyEl.textContent = "ERR: " + String(e);
      }
    }
  }

  setInterval(fillReportModal, 500);
})();
