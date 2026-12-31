(() => {
  if (window.__v674WalletMounted) return;
  window.__v674WalletMounted = true;

  const btn = document.createElement("div");
  Object.assign(btn.style, {
    position: "fixed",
    bottom: "64px",
    left: "12px",
    zIndex: "9999",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#82b1ff",
    background: "rgba(8, 16, 32, 0.9)",
    border: "1px solid rgba(130, 177, 255, 0.5)",
    cursor: "pointer"
  });
  btn.textContent = "SIGN & SEND TX (BASE 84532)";
  document.body.appendChild(btn);

  btn.onclick = async () => {
    const toAddr = prompt("Recipient 0x... address on Base Sepolia (84532):", "0x000000000000000000000000000000000000dEaD");
    if (!toAddr) return;
    const amt = prompt("Amount in ETH:", "0.0001");
    if (!amt) return;

    let fromAddr = "0x0000000000000000000000000000000000000001";
    if (window.ethereum) {
      try {
        const accts = await window.ethereum.request({ method: "eth_requestAccounts" });
        if (accts && accts[0]) fromAddr = accts[0];
      } catch (_) {}
    }

    btn.textContent = "BUILDING EIP-1559 PAYLOAD...";
    try {
      const r = await fetch("http://localhost:8372/api/v674/build_unsigned_tx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: fromAddr, to: toAddr.trim(), amountETH: Number(amt) })
      });
      const built = await r.json();
      if (!built.ok) {
        btn.textContent = `ERR: ${built.error}`;
        return;
      }
      if (window.ethereum) {
        btn.textContent = "AWAITING WALLET SIGNATURE...";
        const txHash = await window.ethereum.request({ method: "eth_sendTransaction", params: [built.unsigned_tx] });
        btn.textContent = `BROADCASTED: ${String(txHash).slice(0, 14)}...`;
      } else {
        await navigator.clipboard.writeText(JSON.stringify(built.unsigned_tx));
        btn.textContent = "UNSIGNED TX COPIED (NO INJECTED WALLET)";
      }
    } catch (e) {
      btn.textContent = "TX CANCELLED OR RPC STANDBY";
    }
    setTimeout(() => { btn.textContent = "SIGN & SEND TX (BASE 84532)"; }, 4500);
  };
})();
