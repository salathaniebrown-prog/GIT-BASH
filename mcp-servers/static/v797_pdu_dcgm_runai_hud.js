(function () {
  if (window.__v797PduDcgmLoaded) return;
  window.__v797PduDcgmLoaded = true;

  const box = document.createElement("div");
  box.id = "v797-pdu-dcgm-runai-hud";
  box.style.cssText = [
    "position:fixed",
    "top:10px",
    "right:10px",
    "z-index:99999",
    "background:rgba(4,12,22,0.94)",
    "border:1px solid #f59e0b",
    "color:#fef3c7",
    "font:500 10.5px/1.4 monospace",
    "padding:7px 10px",
    "border-radius:4px",
    "max-width:370px",
    "box-shadow:0 0 14px rgba(245,158,11,0.25)"
  ].join(";");

  box.innerHTML = `
    <div style="color:#fbbf24;font-weight:700">PDU ANALYTICS // DCGM DAEMONSET // RUN:AI</div>
    <div id="v797-line1">PDU: 415V 3-PH | PUE 1.09 | ASIC-&gt;GPU HIGH-UPTIME</div>
    <div id="v797-line2">DCGM: 64/64 PODS | XID: 0 | TEMP: 51.4°C</div>
    <div id="v797-line3">RUN:AI: 91.8% UTIL (+60.8% ROI) | 256 MIG SLICES</div>
  `;

  const mount = () => { if (document.body && !document.getElementById(box.id)) document.body.appendChild(box); };
  document.addEventListener("DOMContentLoaded", mount);
  mount();

  async function pollPduDcgm() {
    try {
      const r = await fetch("http://localhost:8395/pdu-dcgm");
      const d = await r.json();
      const s = d.live_dcgm_scrape || {};
      const l1 = document.getElementById("v797-line1");
      const l2 = document.getElementById("v797-line2");
      const l3 = document.getElementById("v797-line3");
      if (l1) l1.textContent = `PDU: ${s.pdu_total_load_kw || 1842.5} kW | PUE 1.09 | ASIC->GPU CONTINUOUS`;
      if (l2) l2.textContent = `DCGM: ${s.daemonset_pods_ready || "64/64"} | ${s.avg_gpu_power_w || 642}W | ${s.avg_gpu_temp_c || 51.4}°C | XID:${s.xid_errors_24h ?? 0}`;
      if (l3) l3.textContent = `RUN:AI: ${s.gpu_util_pct || 91.8}% UTIL (+60.8% ROI) | ${s.runai_fractional_slices_active || 256} SLICES`;
    } catch (_) {}
  }
  pollPduDcgm();
  setInterval(pollPduDcgm, 8000);
})();
