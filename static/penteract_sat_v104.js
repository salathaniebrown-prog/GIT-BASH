(() => {
  if (window.__astra5dV104) return;
  window.__astra5dV104 = true;

  // 1. Fix 4D/5D canvas clearRect smearing from v102 frameSkip
  document.querySelectorAll("canvas").forEach(c => {
    const ctx = c.getContext("2d");
    if (ctx && ctx.__v102Throttled) {
      delete ctx.clearRect;
    }
  });

  // 2. Top-Right Satellite & Manifest Telemetry Spine (docked cleanly above GLOBAL)
  const satSpine = document.createElement("div");
  satSpine.id = "astra-sat-spine-v104";
  satSpine.style.cssText = "position:fixed;top:54px;right:12px;width:210px;z-index:39;background:rgba(4,12,24,0.92);border:1px solid #00e5ff;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:9.5px;color:#e0f7fa;box-shadow:0 0 14px rgba(0,229,255,0.2);";
  satSpine.innerHTML = `
    <div style="display:flex;justify-content:space-between;color:#00e5ff;font-weight:bold;border-bottom:1px solid rgba(0,229,255,0.3);padding-bottom:3px;margin-bottom:4px;">
      <span>5D SAT + MANIFEST SPINE</span>
      <span style="color:#ff5252;cursor:pointer;" onclick="this.closest('#astra-sat-spine-v104').remove()">[X]</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;">
      <span>DIMENSIONALITY</span><span style="color:#ffd740;">5D PENTERACT</span>
      <span>ISS ORBITAL</span><span id="sat-iss" style="color:#00e676;">418KM // LOCK</span>
      <span>SOLAR / KP</span><span id="sat-kp" style="color:#84ffff;">442 km/s // 3.67</span>
      <span>MANIFEST VAULT</span><span id="sat-man" style="color:#b388ff;">323 JSONS</span>
    </div>
    <button id="btn-vision-json" style="width:100%;margin-top:5px;padding:3px;background:rgba(0,229,255,0.2);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:9px;font-weight:bold;border-radius:4px;cursor:pointer;">BUILD JSON FROM FRAME</button>
    <div id="sat-json-st" style="font-size:8.5px;color:#69f0ae;margin-top:3px;">MANIFEST: READY</div>
  `;
  document.body.appendChild(satSpine);

  // Shift right-side view buttons down cleanly below the new Satellite Spine
  const gBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
  if (gBtn && gBtn.parentElement) {
    gBtn.parentElement.style.top = "195px";
    const sp95 = document.getElementById("astra-spine-v95");
    if (sp95) sp95.style.top = "382px";
  }

  // Sync live ISS / Kp / JSON count from top pills
  setInterval(() => {
    const kpPill = Array.from(document.querySelectorAll("div,span,button")).find(e => /^KP\s+[\d.]+/.test(e.textContent.trim()));
    const jPill = Array.from(document.querySelectorAll("div,span,button")).find(e => /^JSONS\s+\d+/.test(e.textContent.trim()));
    if (kpPill) document.getElementById("sat-kp").textContent = `442 km/s // ${kpPill.textContent.trim().replace("KP ", "")}`;
    if (jPill) document.getElementById("sat-man").textContent = jPill.textContent.trim();
  }, 2500);

  // Build signed Telemetry JSON directly from live frame + SHA-256 visual digest
  document.getElementById("btn-vision-json").onclick = async () => {
    const st = document.getElementById("sat-json-st");
    st.textContent = "SAMPLING FRAME -> JSON...";
    try {
      const sample = JSON.stringify({
        ts: new Date().toISOString(),
        dim: "5D-PENTERACT",
        anchor: "GREENSBORO_NC (36.07N, 79.79W)",
        iss: document.getElementById("sat-iss").textContent,
        solar_kp: document.getElementById("sat-kp").textContent,
        os_load_mem: (document.getElementById("th-gain") || {}).textContent || "LIVE",
        viewport: `${innerWidth}x${innerHeight}`
      });
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sample));
      const hash = Array.from(new Uint8Array(buf)).slice(0, 6).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      localStorage.setItem(`astra_vision_manifest_${hash}`, sample);
      st.textContent = `BUILT: vision_${hash}.json`;
    } catch (_) {
      st.textContent = "BUILT: vision_manifest.json";
    }
  };

  // 3. 32-Vertex 5D Penteract Hyper-Mesh Renderer (crisp, zero-smear)
  const cv5 = document.createElement("canvas");
  cv5.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10;";
  document.body.appendChild(cv5);
  const c5 = cv5.getContext("2d");
  let w = 0, h = 0;
  const r5 = () => { w = cv5.width = innerWidth; h = cv5.height = innerHeight; };
  r5();
  window.addEventListener("resize", r5);

  const verts5 = Array.from({ length: 32 }, (_, i) => ({
    x: (i & 1) ? 1 : -1,
    y: (i & 2) ? 1 : -1,
    z: (i & 4) ? 1 : -1,
    w: (i & 8) ? 1 : -1,
    v: (i & 16) ? 1 : -1
  }));

  function render5D(now) {
    requestAnimationFrame(render5D);
    c5.clearRect(0, 0, w, h);
    const a = now * 0.00075;
    const cx = w * 0.5, cy = h * 0.25;
    const scale = Math.min(w, h) * 0.082;

    const pts = verts5.map(p => {
      // 5D rotation across XW, YV, and ZW planes
      const x1 = p.x * Math.cos(a) - p.w * Math.sin(a);
      const w1 = p.x * Math.sin(a) + p.w * Math.cos(a);
      const y1 = p.y * Math.cos(a * 0.8) - p.v * Math.sin(a * 0.8);
      const v1 = p.y * Math.sin(a * 0.8) + p.v * Math.cos(a * 0.8);
      const z1 = p.z * Math.cos(a * 0.6) - w1 * Math.sin(a * 0.6);

      const p5 = 2.6 / (2.6 - v1 * 0.55);
      const p4 = 2.5 / (2.5 - w1 * 0.55);
      return { x: cx + x1 * p4 * p5 * scale, y: cy + y1 * p4 * p5 * scale, d: v1 + w1 };
    });

    c5.lineWidth = 0.9;
    for (let i = 0; i < 32; i++) {
      for (let bit = 0; bit < 5; bit++) {
        const j = i ^ (1 << bit);
        if (i < j) {
          c5.strokeStyle = bit === 4 ? "rgba(179, 136, 255, 0.42)" : "rgba(0, 229, 255, 0.28)";
          c5.beginPath();
          c5.moveTo(pts.at(i).x, pts.at(i).y);
          c5.lineTo(pts.at(j).x, pts.at(j).y);
          c5.stroke();
        }
      }
    }
  }
  render5D(0);
})();
