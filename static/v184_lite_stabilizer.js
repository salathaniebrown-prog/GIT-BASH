(function () {
  if (window.__ASTRA_V184_ACTIVE) return;
  window.__ASTRA_V184_ACTIVE = true;

  function stabilizeGPU() {
    const cvs = document.querySelector("canvas");
    if (cvs && cvs.style.filter) {
      cvs.style.filter = "none";
    }
    const r = window.__ASTRA_RENDERER || window.renderer;
    if (r && typeof r.setPixelRatio === "function") {
      r.setPixelRatio(1.0);
    }
    const sc = window.__ASTRA_SCENE || window.scene;
    if (sc) {
      const shell = sc.getObjectByName("astra_v180_terrain_bloom_shell");
      if (shell) shell.visible = false;
    }
  }

  setInterval(stabilizeGPU, 1500);
  stabilizeGPU();
})();
