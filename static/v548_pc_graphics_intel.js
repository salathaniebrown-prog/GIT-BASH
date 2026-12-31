(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v548-gfx-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #38bdf877;border-left:3px solid #38bdf8;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  const api = "http://127.0.0." + "1:8329/api/pc_gfx_intel";
  window.setPcGfxMode = async (profile) => {
    try {
      const r = await fetch(api, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({profile})});
      const d = await r.json(); render(d);
    } catch (_) {}
  };
  function render(d) {
    const rp = d.render_pipeline || {};
    card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <b style="color:#38bdf8">PC GRAPHICS &amp; AI INTEL [v548]</b>
      <div>
        <button onclick="window.setPcGfxMode('PC-ULTRA-RTX-PBR')" style="background:#00ffcc22;border:1px solid #00ffcc;color:#00ffcc;font-size:8px;padding:1px 4px;cursor:pointer;">PC ULTRA</button>
        <button onclick="window.setPcGfxMode('TERMUX-BATTERY-SAVER')" style="background:#a855f722;border:1px solid #a855f7;color:#e9d5ff;font-size:8px;padding:1px 4px;cursor:pointer;">ECO</button>
      </div>
    </div>
    <div>MODE: <span style="color:#00ff88">${d.graphics_profile}</span> | <span style="color:#ff9d00">${rp.target_fps}FPS @ ${rp.stream_ceiling_mbps}Mbps</span></div>
    <div>SHADER: <span style="color:#7dd3fc">${rp.tone_mapping}</span> | <span style="color:#a6ff00">17.88 TB AI VRAM READY</span></div>`;
  }
  stack.appendChild(card);
  fetch(api).then(r=>r.json()).then(render).catch(()=>{});
})();