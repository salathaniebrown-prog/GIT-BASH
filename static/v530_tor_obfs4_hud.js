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
  card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
    <b style="color:#c084fc">TOR OBFS4 BRIDGE &amp; FAIL2BAN [v530]</b>
    <span style="color:#00ff88;font-size:8px;">KEYRING VERIFIED</span>
  </div>
  <div>REPO: <span style="color:#00ffcc">deb.torproject.org</span> | MODE: <span style="color:#ff9d00">PRIVATE OBFS4</span></div>
  <div>PORTS: OR:<span style="color:#00ff88">9001</span> | OBFS4:<span style="color:#00ff88">9443</span> | KEYS: <span style="color:#a6ff00">ED25519 + CERT READY</span></div>
  <div>FAIL2BAN: <span style="color:#00ff88">ACTIVE</span> (sshd + tor-obfs4-guard | 2x adaptive ban)</div>`;
  stack.appendChild(card);
})();