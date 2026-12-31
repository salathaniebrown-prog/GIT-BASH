(() => {
  if (window.__v694AmmMounted) return;
  window.__v694AmmMounted = true;

  const bar = document.createElement("div");
  Object.assign(bar.style, {
    position: "fixed",
    top: "190px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: "9999",
    padding: "3px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#69f0ae",
    background: "rgba(4, 22, 16, 0.92)",
    border: "1px solid rgba(105, 240, 174, 0.55)",
    cursor: "pointer"
  });
  bar.textContent = "AMM ASTRA/USDC | SYNCING POOL...";
  bar.title = "Tap to execute 1,000 USDC -> ASTRA swap on :8370";
  document.body.appendChild(bar);

  async function refreshAmm() {
    try {
      const r = await fetch("http://localhost:8372/api/v693/amm", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `AMM ASTRA/USDC: $${d.spot_price_usdc} | SWAPS: ${d.pool.total_swaps} | FEES: $${d.pool.cumulative_fee_usdc} [TAP BUY 1K]`;
      }
    } catch (_) {}
  }

  bar.onclick = async () => {
    bar.textContent = "EXECUTING AMM CONSTANT-PRODUCT SWAP...";
    try {
      const r = await fetch("http://localhost:8372/api/v693/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side: "BUY_ASTRA", amount: 1000 })
      });
      const d = await r.json();
      if (d.ok) {
        bar.textContent = `SWAPPED 1,000 USDC -> ${d.amount_out} ASTRA ($${d.spot_price_usdc})`;
      }
    } catch (_) {}
  };

  setInterval(refreshAmm, 5000);
  setTimeout(refreshAmm, 1600);
})();
