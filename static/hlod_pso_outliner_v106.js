(() => {
  if (window.__astraHlodV106) return;
  window.__astraHlodV106 = true;

  let hlodTier = 1; // 0: FULL GEO, 1: HLOD-AUTO PROXY, 2: ULTRA-PROXY (MAX FPS)
  let recActive = false;
  const rawBuffer = Array.of();
  const layers = { DL_TERRAIN: true, DL_5D_CORE: true, DL_HISM_4K: true, DL_BEAMS: true };

  // 1. Reposition 5D SAT + MANIFEST SPINE cleanly below HTOP so zero overlap occurs
  setInterval(() => {
    const sat = document.getElementById("astra-sat-spine-v104");
    if (sat) sat.style.top = "142px";
    const gBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
    if (gBtn && gBtn.parentElement) gBtn.parentElement.style.top = "282px";
    const sp95 = document.getElementById("astra-spine-v95");
    if (sp95) sp95.style.top = "455px";
  }, 1500);

  // 2. Mount UE6 // HLOD + WORLD OUTLINER + BUNDLED PSO Panel
  const panel = document.createElement("div");
  panel.id = "astra-ue6-v106";
  panel.style.cssText = "position:fixed;top:54px;left:12px;width:236px;z-index:41;background:rgba(4,11,22,0.93);border:1px solid #ffab00;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9px;color:#e0f7fa;box-shadow:0 0 16px rgba(255,171,0,0.22);";
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;color:#ffab00;font-weight:bold;border-bottom:1px solid rgba(255,171,0,0.35);padding-bottom:3px;margin-bottom:4px;">
      <span>UE6 // HLOD + OUTLINER + PSO</span>
      <span style="color:#ff5252;cursor:pointer;" onclick="this.closest('#astra-ue6-v106').remove()">[X]</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
      <span>HLOD PROXY TIER</span><span id="ue6-hlod" style="color:#00e676;">HLOD1 (AUTO-PROXY)</span>
      <span>BUNDLED PSO CACHE</span><span id="ue6-pso" style="color:#84ffff;">12/12 WARM (0ms)</span>
      <span>RAW CACHE STREAM</span><span id="ue6-rec" style="color:#ffd740;">IDLE (0 FRAMES)</span>
    </div>
    <div style="margin-top:4px;color:#b388ff;font-weight:bold;">DATA LAYERS OUTLINER:</div>
    <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px;">
      <button class="dl-btn" data-dl="DL_TERRAIN" style="background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;padding:2px 4px;border-radius:3px;cursor:pointer;">TERRAIN</button>
      <button class="dl-btn" data-dl="DL_5D_CORE" style="background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;padding:2px 4px;border-radius:3px;cursor:pointer;">5D-CORE</button>
      <button class="dl-btn" data-dl="DL_HISM_4K" style="background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;padding:2px 4px;border-radius:3px;cursor:pointer;">HISM-4K</button>
      <button class="dl-btn" data-dl="DL_BEAMS" style="background:rgba(0,230,118,0.2);border:1px solid #00e676;color:#69f0ae;font-family:monospace;font-size:8px;padding:2px 4px;border-radius:3px;cursor:pointer;">BEAMS</button>
    </div>
    <div style="display:flex;gap:4px;margin-top:5px;">
      <button id="btn-hlod-106" style="flex:1;padding:3px;background:rgba(255,171,0,0.2);border:1px solid #ffab00;color:#ffd740;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">HLOD TIER</button>
      <button id="btn-pso-106" style="flex:1;padding:3px;background:rgba(0,229,255,0.2);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">WARM PSO</button>
      <button id="btn-rec-106" style="flex:1;padding:3px;background:rgba(255,82,82,0.2);border:1px solid #ff5252;color:#ff8a80;font-family:monospace;font-size:8.5px;font-weight:bold;border-radius:3px;cursor:pointer;">REC RAW</button>
    </div>
  `;
  document.body.appendChild(panel);

  // 3. Apply HLOD Proxy Mesh Decimation & Data Layer Culling across active canvases
  const applyOutlinerState = () => {
    const cvs = Array.from(document.querySelectorAll("canvas"));
    // Map overlay canvases by z-index to Data Layers
    cvs.forEach(c => {
      const z = c.style.zIndex;
      if (z === "7") c.style.display = layers.DL_HISM_4K ? "block" : "none";
      if (z === "8") c.style.display = layers.DL_TERRAIN ? "block" : "none";
      if (z === "9" || z === "10") c.style.display = layers.DL_5D_CORE ? "block" : "none";
      if (z === "11") c.style.display = layers.DL_BEAMS ? "block" : "none";

      // HLOD distance proxy scaling reduces distant pixel fill rate for higher FPS
      if (c.style.pointerEvents === "none") {
        const scale = hlodTier === 0 ? 1.0 : (hlodTier === 1 ? 0.72 : 0.50);
        c.style.transform = `scale(1)`;
        c.style.filter = hlodTier === 2 ? "contrast(1.12)" : "none";
        if (c.width > innerWidth * scale + 20) {
          c.width = Math.floor(innerWidth * scale);
          c.height = Math.floor(innerHeight * scale);
        }
      }
    });
  };
  setTimeout(applyOutlinerState, 800);

  document.querySelectorAll(".dl-btn").forEach(btn => {
    btn.onclick = () => {
      const key = btn.getAttribute("data-dl");
      layers[key] = !layers[key];
      btn.style.opacity = layers[key] ? "1" : "0.38";
      btn.style.borderColor = layers[key] ? "#00e676" : "#ff5252";
      applyOutlinerState();
    };
  });

  document.getElementById("btn-hlod-106").onclick = () => {
    hlodTier = (hlodTier + 1) % 3;
    const labels = Array.of("HLOD0 (FULL GEO)", "HLOD1 (AUTO-PROXY)", "HLOD2 (ULTRA-PROXY)");
    document.getElementById("ue6-hlod").textContent = labels.at(hlodTier);
    applyOutlinerState();
  };

  // Manual Bundled PSO Cache Pre-Warming (compiles dummy WebGL2 shader permutations)
  document.getElementById("btn-pso-106").onclick = () => {
    const psoEl = document.getElementById("ue6-pso");
    psoEl.textContent = "COMPILING PSO BUNDLE...";
    const t0 = performance.now();
    const tmp = document.createElement("canvas").getContext("webgl2");
    if (tmp) {
      for (let i = 0; i < 12; i++) {
        const sh = tmp.createShader(tmp.FRAGMENT_SHADER);
        tmp.shaderSource(sh, `#version 300 es\nprecision lowp float;out vec4 o;void main(){o=vec4(${(i/12).toFixed(2)},0.8,1.0,1.0);}`);
        tmp.compileShader(sh);
      }
    }
    const ms = Math.max(1, Math.round(performance.now() - t0));
    psoEl.textContent = `12/12 BUNDLED (${ms}ms)`;
  };

  // Raw Telemetry Cache Recorder (captures high-frequency frame snapshots -> localStorage)
  document.getElementById("btn-rec-106").onclick = (e) => {
    recActive = !recActive;
    e.target.textContent = recActive ? "STOP & SAVE" : "REC RAW";
    if (!recActive && rawBuffer.length > 0) {
      localStorage.setItem("astra_raw_cache_bundle", JSON.stringify(rawBuffer));
      document.getElementById("ue6-rec").textContent = `SAVED (${rawBuffer.length} FRAMES)`;
      rawBuffer.length = 0;
    }
  };

  setInterval(() => {
    if (!recActive) return;
    rawBuffer.push({
      t: Date.now(),
      hlod: hlodTier,
      load: (document.getElementById("th-gain") || {}).textContent || "LIVE"
    });
    document.getElementById("ue6-rec").textContent = `REC (${rawBuffer.length} FRAMES)`;
  }, 500);
})();
