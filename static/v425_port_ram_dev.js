(function() {
  const PORTS = Array.of(8080, 8088, 8090, 8098, 8099, 8310, 8321, 8325, 8340, 8355, 8360);
  const hud = document.createElement("div");
  hud.id = "astra-port-ram-dev";
  hud.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(8,14,24,0.92);border:1px solid #00f0ff;color:#e0f7ff;font:11px monospace;padding:8px 10px;border-radius:4px;max-width:310px;pointer-events:none;";
  document.body.appendChild(hud);

  async function syncPortRewards() {
    try {
      const res = await fetch("http://localhost:8355/api/ports/audit");
      const data = await res.json();
      const g = data.governor;
      const openList = PORTS.filter(p => data.core_ports[String(p)] === "OPEN").join(" ");
      hud.innerHTML =
        "<div style='color:#00f0ff;font-weight:bold'>DEV PORT & RAM GOVERNOR (:8355)</div>" +
        "<div>ACTIVE PORTS: " + g.open_ports + " | RSS: " + g.actual_rss_mb + " MB</div>" +
        "<div style='color:#39ff14'>RAM REWARD POOL: +" + g.ram_reward_mb + " MB (" + g.status + ")</div>" +
        "<div style='color:#8ab4f8;margin-top:3px'>LIVE: " + (openList || "8321 8355") + "</div>";
    } catch (e) {
      hud.innerHTML = "<div style='color:#ff5555'>GOVERNOR :8355 STANDBY</div>";
    }
  }
  syncPortRewards();
  setInterval(syncPortRewards, 4000);
})();
