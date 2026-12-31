(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v543-hw-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #ff9d0077;border-left:3px solid #ff9d00;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  const apiUrl = "http://127.0.0." + "1:8329/api/hw_fleet";
  async function poll(){
    try{
      const r = await fetch(apiUrl, {cache:"no-store"});
      const d = await r.json();
      const t = d.totals;
      card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:#ff9d00">HYDRO ASIC + 4x RTX PRO 6000 [v543]</b>
        <span style="color:#00ff88;font-size:8px;">240V RAIL GUARD</span>
      </div>
      <div>ASIC: <span style="color:#00ffcc">${t.hashrate_ths} TH/s</span> (S21 XP Hydro + Avalon Q + ProRig)</div>
      <div>AI/WS: <span style="color:#a6ff00">${t.vram_gb}GB VRAM</span> | <span style="color:#00ffcc">${t.cores} Cores</span> | <span style="color:#00ff88">${t.ram_gb}GB RAM</span></div>
      <div>POWER: <span style="color:#f43f5e">${t.gpu_rail_watts}W GPU Rail</span> / <span style="color:#ff9d00">${t.total_wall_watts}W Total Wall</span></div>`;
    }catch(_){}
  }
  stack.appendChild(card);
  poll(); setInterval(poll, 8000);
})();