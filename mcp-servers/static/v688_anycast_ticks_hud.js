(() => {
  if (window.__v688HudMounted) return;
  window.__v688HudMounted = true;

  const bar = document.createElement("div");
  Object.assign(bar.style, {
    position: "fixed",
    top: "146px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#84ffff",
    background: "rgba(4, 18, 28, 0.9)",
    border: "1px solid rgba(132, 255, 255, 0.5)",
    cursor: "pointer"
  });
  bar.textContent = "ANYCAST VIP 10.250.255.100 | BFD 50ms | EDGE TICKS SYNCING...";
  bar.title = "Tap to simulate 50ms BFD spine link failover";
  document.body.appendChild(bar);

  bar.onclick = async () => {
    try {
      const r = await fetch("http://localhost:8372/api/v688/bfd_failover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spine: "SPINE-01" })
      });
      const d = await r.json();
      if (d.ok) bar.textContent = `BFD REROUTED (${d.last_failover_ms}ms) -> ACTIVE: ${d.active_dc}`;
    } catch (_) {}
  };

  async function pollTicks() {
    try {
      const r = await fetch("http://localhost:8372/api/v688/ticks", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `VIP ${d.anycast.vip} [${d.anycast.active_dc}] | BTC:$${d.ticks.BTC_USD} | ASTRA:$${d.ticks.ASTRA_USD} | ${d.mempool_tps} TPS`;
      }
    } catch (_) {}
  }

  setInterval(pollTicks, 2500);
  setTimeout(pollTicks, 1100);
})();
