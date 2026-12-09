(function () {
  if (window.__ASTRA_V161_ACTIVE) return;
  window.__ASTRA_V161_ACTIVE = true;

  function alignCockpitGrid() {
    const rpc = document.getElementById("astra-v140-rpc-panel");
    const dock = document.getElementById("astra-v154-dock");
    if (rpc) {
      rpc.style.left = "63%";
      rpc.style.top = "44px";
      rpc.style.width = "min(50vw, 315px)";
      rpc.style.zIndex = "10006";
      const r = rpc.getBoundingClientRect();
      if (dock && r.height > 15) {
        dock.style.left = "63%";
        dock.style.top = Math.round(r.bottom + 4) + "px";
        dock.style.width = "min(50vw, 315px)";
        dock.style.zIndex = "10007";
        dock.style.display = "block";
      }
    }
  }

  setInterval(alignCockpitGrid, 250);
  alignCockpitGrid();
})();
