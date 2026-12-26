(function() {
  const dock = document.createElement("div");
  dock.id = "alstra-dock-v307";
  dock.style.cssText = "position:fixed;bottom:52px;right:10px;z-index:9999;background:rgba(5,12,20,0.88);border:1px solid #00f0ff;border-radius:8px;padding:8px 12px;color:#00f0ff;font-family:monospace;font-size:11px;backdrop-filter:blur(6px);";
  dock.innerHTML = "<b>ASTRA v307 PBR</b> | <span id='v307-ram'>RAM:SYNC</span> | <button id='v307-shed' style='background:#00f0ff;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;'>SHED+BOOST</button>";
  document.body.appendChild(dock);

  function syncV307() {
    fetch("http://localhost:8325/api/sovereign_v307")
      .then(r => r.json())
      .then(d => {
        const el = document.getElementById("v307-ram");
        if (el) el.textContent = "FREE:" + d.ram_free_mb + "MB | FANS:" + d.fans_active;
      }).catch(() => {});
  }

  document.getElementById("v307-shed").onclick = function() {
    if (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.purgeCache) {
      window.ASTRA_SCENE_HOOKS.purgeCache();
    }
    syncV307();
  };

  setInterval(syncV307, 4000);
  syncV307();
})();
