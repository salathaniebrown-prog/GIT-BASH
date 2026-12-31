(function () {
  const hud = document.createElement("div");
  hud.id = "v1099-auto-5d-hud";
  hud.style.cssText = "position:fixed;top:10px;right:10px;z-index:9999;background:rgba(6,14,24,0.86);border:1px solid #00f5d4;border-radius:8px;padding:10px 12px;color:#e0fbfc;font-family:Calibri,sans-serif;font-size:12px;pointer-events:none;min-width:255px;box-shadow:0 0 18px rgba(0,245,212,0.22);";
  document.body.appendChild(hud);

  const poll = async () => {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch("http://localhost:8321/api/v1099/telemetry", { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) return;
      const data = await res.json();
      const rows = Array.of(...data.htop.models).map(m =>
        `<div style="display:flex;justify-content:space-between;margin:2px 0;"><span>${m.slot}. ${m.model}</span><span style="color:#00f5d4;">${m.rss_mb}MB | ${m.cpu_pct}%</span></div>`
      ).join("");
      const pList = Object.entries(data.telemetry.ports).map(([k, v]) =>
        `<span style="margin-right:6px;color:${v === "ONLINE" ? "#38b000" : "#ffbe0b"};">:${k}</span>`
      ).join("");
      hud.innerHTML = `
        <div style="font-weight:bold;color:#00f5d4;margin-bottom:4px;">v1099 AUTO-5D MESH // SHA:${data.audit_sha256.slice(0, 10)}</div>
        <div>RAM: <b>${data.htop.ram_pct}%</b> (${data.htop.avail_mb} MB FREE)</div>
        <div>SAT ${data.telemetry.sat_id}: ${data.telemetry.lat}, ${data.telemetry.lon}</div>
        <div>SOLAR: <b style="color:#ffd166;">${data.telemetry.solar_kw} kW</b> | RTSA :8088: <b style="color:#00bbf9;">${data.rtsa_8088 ? data.rtsa_8088.ingress_kbps : 0} KB/s (${data.rtsa_8088 ? data.rtsa_8088.ring_speed_mult : 1}x)</b></div>
        <div style="margin:4px 0;border-top:1px solid rgba(0,245,212,0.25);padding-top:4px;">${rows}</div>
        <div style="border-top:1px solid rgba(0,245,212,0.25);padding-top:4px;">PORTS: ${pList}</div>
      `;
    } catch (e) {}
  };

  poll();
  setInterval(poll, 3000);
})();
