(() => {
  if (window.__astraFpsV102) return;
  window.__astraFpsV102 = true;

  // 1. Throttle overlay 2D canvases to 30Hz so the 3D WebGL core hits 40-60 FPS
  let frameSkip = false;
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, attrs) {
    const ctx = origGetContext.call(this, type, attrs);
    if (type === "2d" && ctx && !ctx.__v102Throttled) {
      ctx.__v102Throttled = true;
      const origClear = ctx.clearRect.bind(ctx);
      ctx.clearRect = function(x, y, w, h) {
        frameSkip = !frameSkip;
        if (frameSkip) return;
        origClear(x, y, w, h);
      };
    }
    return ctx;
  };

  // 2. Fix ZEN VIEW so it only fades side telemetry cards (never the 3D scene)
  setTimeout(() => {
    const zenBtn = document.getElementById("btn-zen-101");
    if (zenBtn) {
      let zen = false;
      zenBtn.textContent = "ZEN VIEW";
      zenBtn.onclick = (e) => {
        zen = !zen;
        e.target.textContent = zen ? "EXIT ZEN" : "ZEN VIEW";
        const cardIds = Array.of("astra-thermal-hud", "astra-spine-v95");
        cardIds.forEach(id => {
          const el = document.getElementById(id);
          if (el) el.style.opacity = zen ? "0.10" : "1";
        });
        Array.from(document.querySelectorAll("div")).forEach(d => {
          const t = d.textContent || "";
          if ((t.startsWith("3DGS RGB-D") || t.startsWith("HTOP //")) && d.offsetWidth < 320) {
            d.style.opacity = zen ? "0.10" : "1";
          }
        });
      };
    }
  }, 1500);

  // 3. Live High-Load / Breach Alert Pulse on NEURAL CORE SPINE
  setInterval(() => {
    const spine = document.getElementById("astra-spine-v95");
    const htop = Array.from(document.querySelectorAll("div,span")).find(e => /HTOP\s*\/\/\s*LD/.test(e.textContent));
    if (!spine || !htop) return;
    const m = htop.textContent.match(/LD\s+([\d.]+)/);
    const ld = m ? parseFloat(m.at(1)) : 0;
    const breach = document.body.innerText.includes("BREACH");
    if (ld > 12.0 || breach) {
      spine.style.borderColor = "#ff5252";
      spine.style.boxShadow = "0 0 18px rgba(255, 82, 82, 0.45)";
    } else {
      spine.style.borderColor = "#b388ff";
      spine.style.boxShadow = "0 0 14px rgba(179, 136, 255, 0.2)";
    }
  }, 2500);
})();
