(function () {
  if (window.__ASTRA_V179_ACTIVE) return;
  window.__ASTRA_V179_ACTIVE = true;

  let liveAOS = "8.4 Gbps";
  let liveSigma = "1.42σ";
  let liveVault = "#456";

  const layer = document.createElement("div");
  layer.id = "astra-v179-callout-layer";
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9990;overflow:hidden;";
  document.body.appendChild(layer);

  const svgNS = "http://w3.org";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.style.cssText = "position:absolute;inset:0;";
  layer.appendChild(svg);

  const callouts = Array.of(
    { id: "c1", x: -1.35, y: 2.15, z: 0.4, dx: -128, dy: -36, title: "NEURAL DENSITY: 98.4%" },
    { id: "c2", x: 1.42, y: 1.95, z: -0.3, dx: 24, dy: -42, title: "AOS BACKHAUL: 8.4 Gbps" },
    { id: "c3", x: -1.85, y: -0.35, z: 1.2, dx: -138, dy: -26, title: "THERMAL FLUX: NOMINAL" },
    { id: "c4", x: 1.95, y: -0.55, z: 1.1, dx: 22, dy: -22, title: "HYPERDIMENSIONAL MAPPING" }
  );

  const items = Array.of();
  for (let i = 0; i < callouts.length; i++) {
    const cfg = callouts.at(i);
    const poly = document.createElementNS(svgNS, "polyline");
    poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", "rgba(0, 240, 255, 0.72)");
    poly.setAttribute("stroke-width", "1.1");
    svg.appendChild(poly);

    const dot = document.createElementNS(svgNS, "circle");
    dot.setAttribute("r", "2.6");
    dot.setAttribute("fill", "#ffcc66");
    svg.appendChild(dot);

    const tag = document.createElement("div");
    tag.style.cssText = "position:absolute;background:rgba(3,12,24,0.82);border-left:2px solid #00f0ff;border-bottom:1px solid rgba(0,240,255,0.45);color:#bdf9ff;font:9px monospace;padding:2px 6px;letter-spacing:0.6px;white-space:nowrap;text-shadow:0 0 6px rgba(0,240,255,0.5);";
    tag.textContent = cfg.title;
    layer.appendChild(tag);

    items.push({ cfg: cfg, poly: poly, dot: dot, tag: tag });
  }

  function findCamera() {
    if (window.__ASTRA_CAMERA) return window.__ASTRA_CAMERA;
    if (window.camera) return window.camera;
    const sc = window.__ASTRA_SCENE || window.scene;
    if (sc && typeof sc.traverse === "function") {
      let found = null;
      sc.traverse(function (o) { if (o.isCamera) found = o; });
      if (found) {
        window.__ASTRA_CAMERA = found;
        return found;
      }
    }
    return null;
  }

  function projectCallouts() {
    requestAnimationFrame(projectCallouts);
    const cam = findCamera();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const t = Date.now() * 0.0012;

    for (let i = 0; i < items.length; i++) {
      const it = items.at(i);
      const c = it.cfg;
      let sx = w * 0.5 + c.x * 115;
      let sy = h * 0.44 - c.y * 95;

      if (cam && window.THREE && typeof cam.updateMatrixWorld === "function") {
        const v = new window.THREE.Vector3(
          c.x * Math.cos(t * 0.25) - c.z * Math.sin(t * 0.25),
          c.y + Math.sin(t + i) * 0.08,
          c.x * Math.sin(t * 0.25) + c.z * Math.cos(t * 0.25)
        );
        v.project(cam);
        sx = (v.x * 0.5 + 0.5) * w;
        sy = (-v.y * 0.5 + 0.5) * h;
      }

      const ex = sx + (c.dx < 0 ? -24 : 24);
      const ey = sy + c.dy;
      const tx = sx + c.dx;

      it.dot.setAttribute("cx", sx.toFixed(1));
      it.dot.setAttribute("cy", sy.toFixed(1));
      it.poly.setAttribute(
        "points",
        sx.toFixed(1) + "," + sy.toFixed(1) + " " +
        ex.toFixed(1) + "," + ey.toFixed(1) + " " +
        tx.toFixed(1) + "," + ey.toFixed(1)
      );

      it.tag.style.left = (c.dx < 0 ? (tx - it.tag.offsetWidth) : tx) + "px";
      it.tag.style.top = (ey - 16) + "px";

      if (c.id === "c1") it.tag.textContent = "NEURAL DENSITY: 98.4% // AE " + liveSigma;
      if (c.id === "c2") it.tag.textContent = "AOS BACKHAUL: " + liveAOS;
      if (c.id === "c3") it.tag.textContent = "THERMAL FLUX: NOMINAL // VAULT " + liveVault;
    }
  }

  async function syncLabels() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();
      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      const ig = b.vault || {};
      liveAOS = (aos.backhaul_gbps || 8.4) + " Gbps";
      liveSigma = (ae.anomaly_sigma || 1.4) + "σ";
      liveVault = "#" + (ig.total_blocks || 456);
    } catch (e) {}
  }

  setInterval(syncLabels, 2500);
  syncLabels();
  projectCallouts();
})();
