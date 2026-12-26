(function(){
  if(document.getElementById("v942-top-bar")) return;
  Array.of("v935-spine-hud","v936-spine-hud","v938-spine-hud","v939-top-bar","v940-top-bar","v940-toolbar","v940-beacon-card").forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  const ports = Array.of(8371,8373,8377,8379,8380,8381,8383,8395,8396,8397,8399,8401,8402,8403,8405);
  const topBar = document.createElement("div");
  topBar.id = "v942-top-bar";
  topBar.style.cssText = "position:fixed;top:8px;left:8px;right:8px;z-index:9999;background:rgba(5,12,22,0.92);border:1px solid #00f0ff;color:#00ff9d;font:11px/1.4 monospace;padding:7px 12px;border-radius:6px;pointer-events:none;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;";
  topBar.innerText = "DC-ALPHA // READING LIVE /PROC...";
  document.body.appendChild(topBar);

  let d8401 = null, d8403 = null, d8405 = null;
  async function safeJson(p){
    const c = new AbortController(), t = setTimeout(() => c.abort(), 1800);
    try { const r = await fetch("http://localhost:" + p + "/", { signal: c.signal }); clearTimeout(t); return await r.json(); }
    catch(e) { clearTimeout(t); return null; }
  }

  async function poll(){
    const res = await Promise.all(ports.map(p => safeJson(p)));
    let on = 0;
    for(let i = 0; i < ports.length; i++){
      if(res[i]){ on++; if(ports[i]===8401) d8401=res[i]; if(ports[i]===8403) d8403=res[i]; if(ports[i]===8405) d8405=res[i]; }
    }
    const cpu = d8403 ? d8403.cpu_pct : 0;
    const ram = d8403 ? (d8403.ram_used + "/" + d8403.ram_tot + "GB") : "--";
    const disk = d8403 ? (d8403.disk_free + "GB FREE") : "--";
    const mk = d8405 ? String(d8405.merkle).slice(0, 10) + "..." : "--";
    const mode = d8401 ? d8401.mode : "LOCAL";
    topBar.innerHTML =
      "<span><strong>DC-ALPHA</strong> [" + on + "/15]</span>" +
      "<span style='color:#00ff9d;'>CPU: " + cpu + "%</span>" +
      "<span style='color:#00f0ff;'>RAM: " + ram + "</span>" +
      "<span style='color:#ffaa00;'>DISK: " + disk + "</span>" +
      "<span style='color:#b86bff;'>MK: " + mk + " [" + mode + "]</span>";
  }
  poll(); setInterval(poll, 4000);
})();
