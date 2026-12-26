(() => {
  if (window.__v680HudMounted) return;
  window.__v680HudMounted = true;

  const strip = document.createElement("div");
  Object.assign(strip.style, {
    position: "fixed",
    bottom: "10px",
    right: "12px",
    zIndex: "9999",
    padding: "6px 10px",
    borderRadius: "6px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#a7f3d0",
    background: "rgba(4, 18, 22, 0.9)",
    border: "1px solid rgba(52, 211, 153, 0.5)",
    pointerEvents: "none"
  });
  strip.textContent = "TWIN 1:1 | 1,024 H100 | 48 PB | SYNCING...";
  document.body.appendChild(strip);

  async function syncTwin() {
    try {
      const r = await fetch("http://localhost:8364/api/v680/physical_twin", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      strip.textContent =
        `TWIN 1:1 | H100:${d.compute.gpu_utilization_pct}% | ` +
        `DWDM:${d.network.active_fabric_tbps}/3.2Tb/s | ` +
        `PWR:${d.power_cooling.total_facility_mw}MW (PUE ${d.power_cooling.pue}) | ` +
        `EVAP:${d.power_cooling.supply_temp_c}C->${d.power_cooling.exhaust_temp_c}C`;
    } catch (_) {}
  }

  setInterval(syncTwin, 2500);
  setTimeout(syncTwin, 900);
})();
