(() => {
  if (window.__v684HudMounted) return;
  window.__v684HudMounted = true;

  const pill = document.createElement("div");
  Object.assign(pill.style, {
    position: "fixed",
    top: "80px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#f48fb1",
    background: "rgba(18, 6, 20, 0.88)",
    border: "1px solid rgba(244, 143, 177, 0.5)",
    cursor: "pointer"
  });
  pill.textContent = "ASTRA TOKENOMICS | 1B CAP | 50% FEE BURN | TAP TO STRESS-TEST";
  document.body.appendChild(pill);

  const modes = ["BASELINE", "BEAR_70PCT_DRAWDOWN", "MIGRATION_SURGE_5X"];
  let idx = 0;

  async function refreshTok() {
    const sc = modes[idx];
    try {
      const r = await fetch(`http://localhost:8372/api/v684/tokenomics?scenario=${sc}`, { cache: "no-store" });
      const d = await r.json();
      const y4 = d.projection[d.projection.length - 1];
      pill.textContent = `TOKENOMICS [${sc}] | 48M CIRC: ${(y4.net_circulating / 1e6).toFixed(1)}M | BURNED: ${(y4.cumulative_burned / 1e6).toFixed(1)}M | APR: ${y4.est_staking_apr_pct}%`;
    } catch (_) {}
  }

  pill.onclick = () => { idx = (idx + 1) % modes.length; refreshTok(); };
  setTimeout(refreshTok, 1500);
})();
