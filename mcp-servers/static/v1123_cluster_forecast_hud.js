(function () {
  const box = document.createElement("div");
  box.id = "v1123-cluster-forecast-strip";
  box.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9998;background:rgba(6,14,24,0.88);border:1px solid #9b5de5;border-radius:8px;padding:8px 12px;color:#e0fbfc;font-family:Calibri,sans-serif;font-size:11.5px;pointer-events:none;box-shadow:0 0 16px rgba(155,93,229,0.24);";
  document.body.appendChild(box);

  const pollForecast = async () => {
    if (document.hidden) return;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1123/cluster_forecast", { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) return;
      const d = await res.json();
      const c = d.cluster_30_node;
      box.innerHTML = `
        <div style="font-weight:bold;color:#c77dff;">v1123 PENTA-REPO [${d.repos_synced}] // 30-NODE FORECAST</div>
        <div>15m Temp Proj: <b>${c.projected_temp_15m_c}&deg;C</b> | Draw: <b>${c.envelope_draw_kw} kW</b> | Headroom: <b style="color:#38b000;">${c.thermal_headroom_pct}%</b></div>
        <div style="color:#90e0ef;margin-top:2px;">CAM: Tap Rack Pod = Fly-To &bull; Double-Tap / [R] = Overview</div>
      `;
    } catch (e) {}
  };

  pollForecast();
  setInterval(pollForecast, 5000);
})();
