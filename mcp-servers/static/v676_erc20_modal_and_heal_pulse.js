(() => {
  if (window.__v676Mounted) return;
  window.__v676Mounted = true;

  // 1. Compact ERC-20 Mint / Transfer trigger badge
  const ercBtn = document.createElement("div");
  Object.assign(ercBtn.style, {
    position: "fixed",
    bottom: "90px",
    left: "12px",
    zIndex: "9999",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#ea80fc",
    background: "rgba(14, 10, 28, 0.9)",
    border: "1px solid rgba(234, 128, 252, 0.5)",
    cursor: "pointer"
  });
  ercBtn.textContent = "ERC-20 MINT / SEND";
  document.body.appendChild(ercBtn);

  // 2. Dark-glass ERC-20 ABI + EIP-1559 Modal
  const modal = document.createElement("div");
  Object.assign(modal.style, {
    position: "fixed",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    zIndex: "10002",
    width: "290px",
    padding: "12px",
    borderRadius: "8px",
    fontFamily: "monospace",
    fontSize: "11px",
    color: "#e0f7fa",
    background: "rgba(6, 12, 24, 0.96)",
    border: "1px solid rgba(234, 128, 252, 0.65)",
    boxShadow: "0 0 24px rgba(0, 0, 0, 0.85)",
    display: "none"
  });
  modal.innerHTML = `
    <div style="display:flex;justify-content:space-between;margin-bottom:8px;color:#ea80fc;font-weight:bold;">
      <span>ERC-20 CONTRACT CALL (84532)</span>
      <span id="v676-close" style="cursor:pointer;">[X]</span>
    </div>
    <select id="v676-fn" style="width:100%;margin-bottom:6px;padding:4px;background:#0d172a;color:#fff;border:1px solid #334155;">
      <option value="mint(address,uint256)">mint(address,uint256)</option>
      <option value="transfer(address,uint256)">transfer(address,uint256)</option>
      <option value="approve(address,uint256)">approve(address,uint256)</option>
    </select>
    <input id="v676-token" placeholder="Token Contract 0x..." style="width:100%;box-sizing:border-box;margin-bottom:6px;padding:4px;background:#0d172a;color:#fff;border:1px solid #334155;" />
    <input id="v676-to" placeholder="Target Wallet 0x..." style="width:100%;box-sizing:border-box;margin-bottom:6px;padding:4px;background:#0d172a;color:#fff;border:1px solid #334155;" />
    <input id="v676-amt" placeholder="Amount (uint256 wei, e.g. 1000000000000000000)" value="1000000000000000000" style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:4px;background:#0d172a;color:#fff;border:1px solid #334155;" />
    <button id="v676-exec" style="width:100%;padding:6px;background:#7b1fa2;color:#fff;border:none;border-radius:4px;font-family:monospace;cursor:pointer;">ENCODE ABI & SIGN</button>
    <div id="v676-out" style="margin-top:6px;font-size:10px;color:#80cbc4;word-break:break-all;"></div>
  `;
  document.body.appendChild(modal);

  ercBtn.onclick = () => { modal.style.display = "block"; };
  modal.querySelector("#v676-close").onclick = () => { modal.style.display = "none"; };

  modal.querySelector("#v676-exec").onclick = async () => {
    const outEl = modal.querySelector("#v676-out");
    const sig = modal.querySelector("#v676-fn").value;
    const token = modal.querySelector("#v676-token").value.trim();
    const to = modal.querySelector("#v676-to").value.trim();
    const amt = modal.querySelector("#v676-amt").value.trim();
    outEl.textContent = "Encoding ABI calldata on :8370...";
    try {
      const encRes = await fetch("http://localhost:8372/api/v675/encode_calldata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature: sig, args: [to, amt] })
      });
      const enc = await encRes.json();
      if (!enc.ok) { outEl.textContent = "ABI ERR: " + (enc.error || "invalid"); return; }

      let fromAddr = "0x0000000000000000000000000000000000000001";
      if (window.ethereum) {
        try {
          const accts = await window.ethereum.request({ method: "eth_requestAccounts" });
          if (accts && accts[0]) fromAddr = accts[0];
        } catch (_) {}
      }
      const txRes = await fetch("http://localhost:8372/api/v674/build_unsigned_tx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: fromAddr, to: token, amountETH: 0, data: enc.calldata })
      });
      const built = await txRes.json();
      if (!built.ok) { outEl.textContent = "TX ERR: " + built.error; return; }

      if (window.ethereum) {
        const hash = await window.ethereum.request({ method: "eth_sendTransaction", params: [built.unsigned_tx] });
        outEl.textContent = "SENT TX: " + hash;
      } else {
        await navigator.clipboard.writeText(JSON.stringify(built.unsigned_tx));
        outEl.textContent = "COPIED EIP-1559 CALLDATA TX TO CLIPBOARD";
      }
    } catch (_) {
      outEl.textContent = "Error reaching :8370 or wallet rejected.";
    }
  };

  // 3. Real-Time Self-Heal Telemetry Pulse Banner + 3D Beacon Shockwave
  const healBanner = document.createElement("div");
  Object.assign(healBanner.style, {
    position: "fixed",
    top: "64px",
    right: "12px",
    zIndex: "10001",
    padding: "4px 9px",
    borderRadius: "5px",
    fontFamily: "monospace",
    fontSize: "10px",
    color: "#00ff88",
    background: "rgba(4, 24, 16, 0.92)",
    border: "1px solid rgba(0, 255, 136, 0.55)",
    display: "none",
    pointerEvents: "none"
  });
  document.body.appendChild(healBanner);

  let lastHealCount = null;
  function pulseBeacon3D(port) {
    const scene = window.scene || window.__ASTRA_SCENE__;
    if (!window.THREE || !scene) return;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.userData && obj.userData.port === port) {
        obj.scale.setScalar(2.1);
        obj.material.color.setHex(0x00ff88);
        setTimeout(() => obj.scale.setScalar(1.0), 1800);
      }
    });
  }

  async function pollHealer() {
    try {
      const r = await fetch("http://localhost:8364/api/v675/healer_stats", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (lastHealCount !== null && d.heals_triggered > lastHealCount && Array.isArray(d.recent_heals) && d.recent_heals[0]) {
        const h = d.recent_heals[0];
        healBanner.textContent = `AUTO-HEALED :${h.port} (${h.ok ? "RECOVERED" : "RETRYING"})`;
        healBanner.style.display = "block";
        pulseBeacon3D(h.port);
        setTimeout(() => { healBanner.style.display = "none"; }, 4500);
      }
      lastHealCount = d.heals_triggered;
    } catch (_) {}
  }

  setInterval(pollHealer, 4000);
  setTimeout(pollHealer, 1200);
})();
