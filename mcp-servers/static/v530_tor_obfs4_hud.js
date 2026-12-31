(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v530-tor-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #a855f777;border-left:3px solid #a855f7;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  let pulse = "ARMED (30s HMAC)";
  window.triggerStealthKnock = async () => { fetch("/api/shell_catcher_knock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({host:"127.0.0.1"})}).catch(()=>{});
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,"0")).join("");
    pulse = "KNOCK:" + rnd + " -> 60s OPEN";
    render();
  };
  function render() {
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#c084fc">ZERO-TRUST OBFS4 &amp; NFT-KNOCK [v531]</b>
      <button onclick="window.triggerStealthKnock()" style="background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-size:8px;padding:2px 5px;cursor:pointer;">KNOCK + ROTATE</button>
    </div>
    <div>STEALTH GATE: <span style="color:#00ff88">NFTABLES DROP</span> | UDP:<span style="color:#ff9d00">41927</span> &rarr; TCP:<span style="color:#00ffcc">9443</span></div>
    <div>OBFS4 MODE: <span style="color:#a6ff00">IAT-2 PARANOID</span> | FAIL2BAN: <span style="color:#00ff88">2x ADAPTIVE</span></div>
    <div style="margin-top:3px;color:#7dd3fc;">PULSE: <span style="color:#00ffcc">${pulse}</span></div>`;
  }
  render();
  stack.appendChild(card);
})();