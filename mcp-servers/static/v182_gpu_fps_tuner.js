(function () {
  if (window.__ASTRA_V182_ACTIVE) return;
  window.__ASTRA_V182_ACTIVE = true;

  let mode = "AUTO";
  let frames = 0;
  let lastTick = performance.now();
  let liveFps = 36;
  let drawCalls = 0;
  let triangles = 0;

  function hookRenderer() {
    if (!window.THREE || !window.THREE.WebGLRenderer || window.THREE.__ASTRA_GPU_HOOKED) return;
    window.THREE.__ASTRA_GPU_HOOKED = true;
    const origRender = window.THREE.WebGLRenderer.prototype.render;
    window.THREE.WebGLRenderer.prototype.render = function () {
      frames++;
      if (!window.__ASTRA_RENDERER) window.__ASTRA_RENDERER = this;
      const res = origRender.apply(this, arguments);
      if (this.info && this.info.render) {
        drawCalls = this.info.render.calls || 0;
        triangles = this.info.render.triangles || 0;
      }
      return res;
    };
  }

  function applyTuningProfile(tier) {
    const sc = window.__ASTRA_SCENE || window.scene;
    const cvs = document.querySelector("canvas");
    const renderer = window.__ASTRA_RENDERER;

    if (tier === "ECO") {
      if (renderer && typeof renderer.setPixelRatio === "function") renderer.setPixelRatio(1.0);
      if (cvs) cvs.style.filter = "contrast(1.04) saturate(1.12)";
      if (sc) {
        const shell = sc.getObjectByName("astra_v180_terrain_bloom_shell");
        if (shell) shell.visible = false;
      }
    } else if (tier === "ULTRA") {
      if (renderer && typeof renderer.setPixelRatio === "function") renderer.setPixelRatio(Math.min(2.0, window.devicePixelRatio || 1.5));
      if (cvs) cvs.style.filter = "contrast(1.10) saturate(1.28) drop-shadow(0 0 14px rgba(0, 235, 255, 0.36))";
      if (sc) {
        const shell = sc.getObjectByName("astra_v180_terrain_bloom_shell");
        if (shell) shell.visible = true;
      }
    } else {
      if (renderer && typeof renderer.setPixelRatio === "function") renderer.setPixelRatio(1.25);
      if (cvs) cvs.style.filter = "contrast(1.07) saturate(1.20) drop-shadow(0 0 10px rgba(0, 235, 255, 0.25))";
      if (sc) {
        const shell = sc.getObjectByName("astra_v180_terrain_bloom_shell");
        if (shell) shell.visible = true;
      }
    }
  }

  function mountGpuBar() {
    const hud = document.getElementById("astra-v171-cockpit");
    if (!hud || document.getElementById("v182-gpu-bar")) return;

    const bar = document.createElement("div");
    bar.id = "v182-gpu-bar";
    bar.style.cssText = "margin-top:4px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.28);display:flex;justify-content:space-between;align-items:center;gap:4px;font:8.5px monospace;color:#8efcff;";

    const stats = document.createElement("span");
    stats.id = "v182-gpu-stats";
    stats.textContent = "GPU: 36FPS | DC:0 | TRI:0";

    const btn = document.createElement("button");
    btn.id = "v182-gpu-mode";
    btn.textContent = "TUNER: AUTO";
    btn.style.cssText = "background:#082436;color:#7cf7ff;border:1px solid #00d4ff;font:8px monospace;padding:1px 5px;border-radius:3px;";

    const tiers = Array.of("AUTO", "ULTRA", "BALANCED", "ECO");
    btn.addEventListener("click", function () {
      const nextIdx = (tiers.indexOf(mode) + 1) % tiers.length;
      mode = tiers.at(nextIdx);
      btn.textContent = "TUNER: " + mode;
      if (mode !== "AUTO") applyTuningProfile(mode);
    });

    bar.appendChild(stats);
    bar.appendChild(btn);
    hud.appendChild(bar);
  }

  setInterval(function () {
    hookRenderer();
    mountGpuBar();
    const now = performance.now();
    const dt = (now - lastTick) / 1000.0;
    if (dt > 0) {
      liveFps = Math.round(frames / dt);
      frames = 0;
      lastTick = now;
    }

    let activeTier = mode;
    if (mode === "AUTO") {
      activeTier = liveFps < 22 ? "ECO" : (liveFps > 34 ? "ULTRA" : "BALANCED");
      applyTuningProfile(activeTier);
    }

    const st = document.getElementById("v182-gpu-stats");
    if (st) {
      const kTri = (triangles / 1000).toFixed(1) + "k";
      st.textContent = "GPU:" + liveFps + "FPS | DC:" + drawCalls + " | TRI:" + kTri + " [" + activeTier + "]";
      st.style.color = liveFps < 22 ? "#ff9e5e" : "#8efcff";
    }
  }, 1000);

  hookRenderer();
})();
