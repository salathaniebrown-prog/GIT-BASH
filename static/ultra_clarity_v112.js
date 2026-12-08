(() => {
  if (window.__astraClarityV112) return;
  window.__astraClarityV112 = true;

  // 1. Cinematic Deep-Space Vignette & Crisp Contrast Frame
  const vig = document.createElement("div");
  vig.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:13;background:radial-gradient(circle at 50% 42%, rgba(0,0,0,0) 44%, rgba(2,6,14,0.68) 100%);";
  document.body.appendChild(vig);

  // 2. Refine Canvas Layering: shrink blocky HISM squares & suppress cluttered center text
  const refineVisuals = () => {
    // Tone down blocky WebGL2 HISM canvas (zIndex 7) so 5D Core & Globe stay razor-sharp
    const glCv = Array.from(document.querySelectorAll("canvas")).find(c => c.style.zIndex === "7");
    if (glCv) {
      glCv.style.opacity = "0.26";
      glCv.style.filter = "blur(0.4px) saturate(1.4)";
    }

    // Boost crispness & additive glow on 5D Penteract + Dual Core + Thermal Terrain
    Array.from(document.querySelectorAll("canvas")).forEach(c => {
      const z = c.style.zIndex;
      if (z === "8" || z === "9" || z === "10") {
        c.style.opacity = "0.96";
        c.style.filter = "drop-shadow(0 0 6px rgba(0, 229, 255, 0.35))";
      }
      // Hide noisy trace text labels (zIndex 12) while keeping glowing trace arcs
      if (z === "12") {
        const ctx = c.getContext("2d");
        if (ctx && !ctx.__v112CleanText) {
          ctx.__v112CleanText = true;
          ctx.fillText = () => {};
        }
      }
    });

    // Fix right-rail spacing: HTOP (54px) -> 5D SAT (134px) -> ASTRA-SWARM (248px) -> NAV (362px) -> NEURAL SPINE (512px)
    const sat = document.getElementById("astra-sat-spine-v104");
    if (sat) {
      sat.style.top = "134px";
      sat.style.right = "12px";
      sat.style.width = "196px";
    }
    const swarm = Array.from(document.querySelectorAll("div")).find(d => d.textContent.startsWith("ASTRA-SWARM //") && d.offsetWidth < 300);
    if (swarm) {
      swarm.style.top = "252px";
      swarm.style.right = "12px";
      swarm.style.left = "auto";
      swarm.style.width = "196px";
      swarm.style.background = "rgba(4, 10, 20, 0.96)";
    }
    const gBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
    if (gBtn && gBtn.parentElement) {
      gBtn.parentElement.style.top = "366px";
    }
    const sp95 = document.getElementById("astra-spine-v95");
    if (sp95) {
      sp95.style.top = "516px";
      sp95.style.right = "12px";
      sp95.style.width = "196px";
    }
  };

  setTimeout(refineVisuals, 500);
  setInterval(refineVisuals, 1800);
})();
