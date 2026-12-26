(function () {
  if (window.__ASTRA_V282) return;
  window.__ASTRA_V282 = true;
  window.__ASTRA_FPS_CAP = 30;

  // 1. Clamp WebGLRenderer pixelRatio & hook render() at 30 FPS (33.3ms)
  function patchRenderer() {
    const r = window.renderer || (window.__ASTRA_HOOK && window.__ASTRA_HOOK.renderer) || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.renderer);
    if (!r || r.__v282Patched) return Boolean(r);
    r.__v282Patched = true;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    const origRender = r.render.bind(r);
    let lastDraw = 0;
    r.render = function (scene, camera) {
      if (document.hidden) return;
      const now = performance.now();
      const minDelta = 1000 / (window.__ASTRA_FPS_CAP || 30);
      if (now - lastDraw < minDelta) return;
      lastDraw = now;
      origRender(scene, camera);
    };
    return true;
  }

  // 2. Add [30 FPS / 60 FPS] toggle button to #astra-bar
  function addFpsBtn() {
    const bar = document.getElementById("astra-bar");
    if (!bar || document.getElementById("b-fps")) return Boolean(bar);
    const btn = document.createElement("button");
    btn.id = "b-fps";
    btn.textContent = "30FPS";
    btn.onclick = function () {
      window.__ASTRA_FPS_CAP = window.__ASTRA_FPS_CAP === 30 ? 60 : 30;
      this.textContent = window.__ASTRA_FPS_CAP + "FPS";
    };
    bar.appendChild(btn);
    return true;
  }

  const iv = setInterval(() => {
    const okR = patchRenderer();
    const okB = addFpsBtn();
    if (okR && okB) clearInterval(iv);
  }, 500);
})();
