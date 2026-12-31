(function () {
  if (!window.location.pathname.includes("home-dc")) return;
  const card = document.createElement("div");
  card.id = "v1100-home-dc-card";
  card.style.cssText = "margin:10px 0;padding:12px;border-radius:10px;background:rgba(10,18,30,0.92);border:1px solid #00f5d4;color:#e0fbfc;font-family:Calibri,sans-serif;font-size:13px;";
  const anchor = document.querySelector("main") || document.body;
  anchor.prepend(card);

  const syncCard = async () => {
    try {
      const res = await fetch("http://localhost:8321/api/v1099/telemetry");
      if (!res.ok) return;
      const d = await res.json();
      const top3 = Array.of(...d.htop.models).slice(0, 7).map(m =>
        `<span style="display:inline-block;margin:2px 6px 2px 0;padding:2px 6px;background:rgba(0,245,212,0.12);border-radius:4px;">${m.model}: <b>${m.cpu_pct}%</b> (${m.rss_mb}MB)</span>`
      ).join("");
      card.innerHTML = `
        <div style="font-weight:bold;color:#00f5d4;margin-bottom:6px;">v1100 AUTONOMOUS 7-MODEL &amp; SAT-SOLAR FEED // ${d.audit_sha256.slice(0, 12)}</div>
        <div style="margin-bottom:6px;">SAT <b>${d.telemetry.sat_id}</b> (${d.telemetry.lat}, ${d.telemetry.lon}) &bull; SOLAR: <b style="color:#ffd166;">${d.telemetry.solar_kw} kW</b> &bull; RAM: <b>${d.htop.ram_pct}%</b></div>
        <div>${top3}</div>
      `;
    } catch (e) {}
  };

  syncCard();
  setInterval(syncCard, 3000);
})();
