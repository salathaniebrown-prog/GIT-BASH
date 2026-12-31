(() => {
  if (window.__v673HudMounted) return;
  window.__v673HudMounted = true;

  const badge = document.createElement("div");
  Object.assign(badge.style, {
    position: "fixed",
    bottom: "38px",
    left: "12px",
    zIndex: "9999",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#69f0ae",
    background: "rgba(6, 16, 26, 0.88)",
    border: "1px solid rgba(105, 240, 174, 0.45)",
    pointerEvents: "none"
  });
  badge.textContent = "ED25519 + BASE SEPOLIA 84532 | SYNCING...";
  document.body.appendChild(badge);

  async function refreshProofAndChain() {
    let sigState = "ED25519:CHECKING";
    let chainState = "84532:LOCAL";
    try {
      const sRes = await fetch("http://localhost:8372/api/v672/signed_merkle", { cache: "no-store" });
      const signed = await sRes.json();
      const vRes = await fetch("http://localhost:8372/api/v672/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signed)
      });
      const ver = await vRes.json();
      sigState = ver.valid ? `ED25519:VERIFIED (${String(signed.signature_hex).slice(0, 10)}...)` : "ED25519:INVALID";
    } catch (_) {}

    try {
      const cRes = await fetch("http://localhost:8372/api/v673/chain_status", { cache: "no-store" });
      const ch = await cRes.json();
      if (ch.ok && ch.block_number) chainState = `BASE-SEPOLIA #${ch.block_number}`;
    } catch (_) {}

    badge.textContent = `${sigState} | ${chainState}`;
  }

  setInterval(refreshProofAndChain, 6000);
  setTimeout(refreshProofAndChain, 1000);
})();
