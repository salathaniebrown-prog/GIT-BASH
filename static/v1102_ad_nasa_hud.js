(function () {
  const panel = document.createElement("div");
  panel.id = "v1102-ad-nasa-panel";
  panel.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:9998;background:rgba(6,14,24,0.88);border:1px solid #00bbf9;border-radius:8px;padding:10px 12px;color:#e0fbfc;font-family:Calibri,sans-serif;font-size:11.5px;pointer-events:none;max-width:410px;box-shadow:0 0 18px rgba(0,187,249,0.22);";
  document.body.appendChild(panel);

  const pollV1102 = async () => {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1102/ad_hardware", { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) return;
      const d = await res.json();

      const adHtml = Array.of(...d.active_directory).map(o =>
        `<div style="display:flex;justify-content:space-between;gap:8px;"><span><b>${o.sam}</b> (${o.ou})</span><span style="color:#38b000;">${o.status}</span></div>`
      ).join("");

      const hwHtml = Array.of(...d.hardware_analysis).map(h =>
        `<div style="margin-top:4px;padding-top:3px;border-top:1px dashed rgba(0,187,249,0.25);">
          <div style="color:#ffd166;font-weight:bold;">${h.node} // ${h.aero_fan_rpm} RPM (${h.cfm_airflow} CFM) &bull; ${h.temp_c}&deg;C</div>
          <div>${h.cpu} | ${h.gpu}</div>
          <div style="color:#90e0ef;">MEM: ${h.ram_ddr5}</div>
        </div>`
      ).join("");

      panel.innerHTML = `
        <div style="font-weight:bold;color:#00bbf9;margin-bottom:4px;">v1102 AD [${d.domain}] + NASA EXECUTIONER &amp; HPE SBC-2</div>
        <div style="color:#00f5d4;margin-bottom:4px;">RAM DECREASE: <b>${d.ram_decrease.ram_used_pct}%</b> USED (${d.ram_decrease.avail_mb}MB FREE | GC Freed: ${d.ram_decrease.gc_objects_freed})</div>
        <div style="margin-bottom:4px;">${adHtml}</div>
        ${hwHtml}
      `;
    } catch (e) {}
  };

  pollV1102();
  setInterval(pollV1102, 4000);
})();
