(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:330px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v527-vrdp-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.92);border:1px solid #00ffcc66;border-left:3px solid #00ffcc;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  let state = {virtual_displays:[], headless_vms:[]};

  window.vmRpc = async (payload) => {
    try {
      const r = await fetch("/api/vm_vrdp_ctl", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)});
      if (r.ok) { state = await r.json(); render(); }
    } catch (_) {}
  };

  function render() {
    const vd = state.virtual_displays.map(d => `<span style="color:#00ff88">${d.id}:${d.res}</span>`).join(" | ") || "VDISP-0:4K@120";
    const vms = state.headless_vms.map(v => `<div style="margin-top:3px;border-top:1px solid #1e293b;padding-top:2px;">
      <b>${v.name}</b> [${v.state}] VRDP:<span style="color:#ff9d00">:${v.vrdp_port}</span> (${v.vrde})
      <button onclick="window.vmRpc({action:'toggle_vrdp',vm:'${v.name}'})" style="float:right;background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-size:8px;cursor:pointer;">VRDP</button>
    </div>`).join("");
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#00ffcc">CLOUD V-DISPLAY &amp; HEADLESS VRDP [v527]</b>
      <button onclick="window.vmRpc({action:'activate_vdisplay',res:'3840x2160@120'})" style="background:#a855f722;border:1px solid #a855f7;color:#e9d5ff;font-size:8px;padding:2px 5px;cursor:pointer;">+4K V-MON</button>
    </div>
    <div>DISPLAYS: ${vd}</div>
    <div style="margin-top:4px;">${vms}</div>`;
  }
  stack.appendChild(card);
  window.vmRpc({action:"status"});
})();