(function(){
  if(document.getElementById("v444-mem-bar")) return;
  var bar = document.createElement("div");
  bar.id = "v444-mem-bar";
  bar.style.cssText = "position:fixed;top:10px;right:330px;z-index:99998;background:rgba(6,24,18,0.96);border:1px solid #10b981;border-radius:6px;color:#d1fae5;font-family:Calibri,sans-serif;font-size:11px;padding:6px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 0 12px rgba(16,185,129,0.28);";
  bar.innerHTML = "<span id='v444-mem-txt'>[v444 MEM-COMPRESS] Probing RAM...</span>" +
                  "<button id='v444-reclaim-btn' style='background:#059669;color:#ffffff;border:none;border-radius:4px;padding:3px 7px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>RECLAIM RAM</button>";
  document.body.appendChild(bar);

  function updateMem(url){
    fetch(url || "http://localhost:8365/api/v452/mem")
      .then(function(r){ return r.json(); })
      .then(function(d){
        var el = document.getElementById("v444-mem-txt");
        if(el && d){
          el.textContent = "[v444 " + d.platform + "] RAM: " + d.ram_used_pct + "% (" + d.ram_avail_mb + "MB Free) | ZRAM: " + d.zram_swap_used_mb + "MB | Trims: " + d.reclaim_runs;
        }
      }).catch(function(){});
  }

  document.getElementById("v444-reclaim-btn").onclick = function(){
    document.getElementById("v444-mem-txt").textContent = "Trimming idle working sets + WAL...";
    updateMem("http://localhost:8365/api/v452/mem_reclaim");
  };

  updateMem();
  setInterval(function(){ updateMem(); }, 12000);
})();
