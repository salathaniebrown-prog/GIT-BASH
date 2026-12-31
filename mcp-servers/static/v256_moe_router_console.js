(function(){
  const box = document.createElement("div");
  box.id = "moe-router-console";
  box.style.cssText = "position:fixed;top:10px;left:10px;z-index:99999;background:rgba(0,0,0,0.92);border:1px solid #00f0ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10px;color:#00f0ff;box-shadow:0 0 12px rgba(0,240,255,0.28);width:235px;";
  box.innerHTML = `<b>[MoE ROUTER CONSOLE // 8310]</b>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <input id="moe-q" type="text" placeholder="Route prompt to expert..." style="flex:1;background:#040810;color:#00ff88;border:1px solid #0088aa;border-radius:4px;padding:3px 5px;font-family:monospace;font-size:10px;outline:none;"/>
      <button id="moe-send" style="background:#002b36;color:#00ff88;border:1px solid #00ff88;border-radius:4px;padding:3px 7px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer;">RUN</button>
    </div>
    <div id="moe-out" style="margin-top:5px;color:#aaddff;font-size:9.5px;max-height:54px;overflow-y:auto;">READY // EXPERTS: CORE | 3D | VAULT</div>`;
  document.body.appendChild(box);

  const qEl = document.getElementById("moe-q");
  const outEl = document.getElementById("moe-out");
  async function runMoe(){
    const q = qEl.value.trim();
    if (!q) return;
    outEl.textContent = "ROUTING...";
    try {
      const r = await fetch("http://localhost:8323/moe?q=" + encodeURIComponent(q));
      const d = await r.json();
      outEl.innerHTML = `<span style="color:#00ff88;">${d.reply}</span>`;
      qEl.value = "";
    } catch(e) { outEl.textContent = "ROUTER SYNCING (15s)..."; }
  }
  document.getElementById("moe-send").onclick = runMoe;
  qEl.addEventListener("keydown", (e) => { if (e.key === "Enter") runMoe(); });
})();