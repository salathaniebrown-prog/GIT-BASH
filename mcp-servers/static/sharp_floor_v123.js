(() => {
  if (window.__astraSharpV123) return;
  window.__astraSharpV123 = true;

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  function sharpenAllLayers() {
    Array.from(document.querySelectorAll("canvas")).forEach(c => {
      const z = c.style.zIndex;
      if (c.style.pointerEvents !== "none") return;

      // 1. Lock crisp native pixel resolution (fixes blurry HLOD downscaling)
      const targetW = Math.floor(innerWidth * dpr);
      const targetH = Math.floor(innerHeight * dpr);
      if (Math.abs(c.width - targetW) > 10) {
        c.width = targetW;
        c.height = targetH;
        const ctx = c.getContext("2d");
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      c.style.imageRendering = "crisp-edges";

      // 2. Balanced high-contrast layer hierarchy:
      // z=7: HISM micro-starfield (subtle 18% ambient depth)
      if (z === "7") {
        c.style.opacity = "0.18";
        c.style.filter = "none";
      }
      // z=8: Thermal Elevation Floor Grid (crisp 58% architectural floor)
      if (z === "8") {
        c.style.opacity = "0.58";
        c.style.filter = "contrast(1.25) saturate(1.2)";
      }
      // z=9: Dual-Core Inner Lattice (crisp 72% holographic core)
      if (z === "9") {
        c.style.opacity = "0.72";
        c.style.filter = "drop-shadow(0 0 4px rgba(0, 229, 255, 0.45))";
      }
      // z=11 & z=12: Sim-to-Real Trajectories & 7-DoF VLA Gripper Reticle (razor-sharp 95%)
      if (z === "11" || z === "12") {
        c.style.opacity = "0.95";
        c.style.filter = "drop-shadow(0 0 5px rgba(0, 230, 118, 0.4))";
      }
    });
  }

  setTimeout(sharpenAllLayers, 400);
  setInterval(sharpenAllLayers, 2000);
  window.addEventListener("resize", sharpenAllLayers);
})();
