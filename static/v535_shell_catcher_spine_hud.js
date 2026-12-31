(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v535-spine-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #38bdf877;border-left:3px solid #38bdf8;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
    <b style="color:#38bdf8">SHELL-CATCHER SPINE [v535]</b>
    <span style="color:#00ff88;font-size:8px;">NIST 800-53 / POSIX</span>
  </div>
  <div>LEGACY ENGINE: <span style="color:#00ffcc">/bin/sh POSIX.1</span> (RHEL/Solaris/AIX/BSD)</div>
  <div>INTEGRITY: <span style="color:#a6ff00">SHA-256 MERKLE CHAIN</span> &rarr; astra_datalab.db</div>
  <div>ISOLATION: <span style="color:#00ff88">SCOPED TO shell-catcher</span> (0 CROSS-REPO DRIFT)</div>`;
  stack.appendChild(card);
})();