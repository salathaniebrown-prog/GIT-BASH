(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v555-mmu-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #a855f777;border-left:3px solid #a855f7;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  const mmuApi = "http://127.0.0." + "1:8329/api/mmu_walk";
  const datApi = "http://127.0.0." + "1:8329/api/ibmz_dat";
  const dcUrl  = "http://127.0.0." + "1:8329/shell-catcher";

  async function syncMmuDat() {
    try {
      const [rm, rd] = await Promise.all([fetch(mmuApi), fetch(datApi)]);
      const m = await rm.json(), d = await rd.json();
      card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:#c084fc">MMU 2D WALKER &amp; IBM Z DAT [v555]</b>
        <button onclick="window.open('${dcUrl}','_blank')" style="background:#a855f722;border:1px solid #a855f7;color:#e9d5ff;font-size:8px;padding:1px 5px;cursor:pointer;">WALKER :8329</button>
      </div>
      <div>MMU: <span style="color:#00ffcc">${m.root_register}</span> | <span style="color:#ff9d00">${m.cold_tlb_dependent_loads} Dep Loads</span></div>
      <div>IBM Z: <span style="color:#a6ff00">${d.page_mode}</span> (${d.walk_depth}-Walk) | <span style="color:#00ff88">LFAREA 2.5TB LOCKED</span></div>`;
    } catch (_) {}
  }
  stack.appendChild(card);
  syncMmuDat();
  setInterval(syncMmuDat, 10000);
})();