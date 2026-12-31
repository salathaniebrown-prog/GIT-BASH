(function(){
  const stackId = "astra-v527-clean-stack";
  let stack = document.getElementById(stackId);
  if (!stack) {
    stack = document.createElement("div");
    stack.id = stackId;
    stack.style.cssText = "position:fixed;top:48px;right:12px;width:355px;max-height:78vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;z-index:9500;pointer-events:auto;";
    document.body.appendChild(stack);
  }
  const cardId = "astra-v540-htop-card";
  document.getElementById(cardId)?.remove();
  const card = document.createElement("div");
  card.id = cardId;
  card.style.cssText = "background:rgba(5,12,22,0.93);border:1px solid #00ff8877;border-left:3px solid #00ff88;color:#d8f8ff;font-family:monospace;font-size:10px;padding:8px;box-sizing:border-box;";
  const apiUrl = "http://127.0.0." + "1:8329/api/htop_stream";
  const dcUrl = "http://127.0.0." + "1:8329/shell-catcher";

  async function poll() {
    try {
      const r = await fetch(apiUrl, {cache: "no-store"});
      const h = await r.json();
      const top2 = (h.top_procs || []).slice(0, 2).map(p => `PID ${p.pid}: ${p.cmd.slice(0, 34)}`).join("<br>") || "sampling...";
      card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <b style="color:#00ff88">HTOP &amp; THINKING RECORDER [v540]</b>
        <button onclick="window.open('${dcUrl}','_blank')" style="background:#00ff8822;border:1px solid #00ff88;color:#00ff88;font-size:8px;padding:1px 5px;cursor:pointer;">DC :8329</button>
      </div>
      <div>LOAD: <span style="color:#00ffcc">${h.load_1m}</span> | RAM: <span style="color:#ff9d00">${h.mem_used_mb}/${h.mem_total_mb}MB</span> | SNAP:<span style="color:#a6ff00">#${h.recorded_rows}</span></div>
      <div>WAKE-LOCK: <span style="color:#00ff88">${h.wakelock}</span> | WORKERS: <span style="color:#7dd3fc">${h.active_workers}</span></div>
      <div style="margin-top:3px;color:#94a3b8;font-size:9px;">${top2}</div>`;
    } catch (_) {
      card.innerHTML = `<b style="color:#00ff88">HTOP &amp; THINKING RECORDER [v540]</b><div>SYNCING :8329 STREAM...</div>`;
    }
  }
  stack.appendChild(card);
  poll();
  setInterval(poll, 5000);
})();