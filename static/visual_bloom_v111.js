(() => {
  if (window.__astraVisualV111) return;
  window.__astraVisualV111 = true;

  let cinemaMode = false;

  // 1. Volumetric Core Halo & Crisp Depth Contrast Canvas (sits cleanly behind Dual Core)
  const haloCv = document.createElement("canvas");
  haloCv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:6;";
  document.body.appendChild(haloCv);
  const hCtx = haloCv.getContext("2d");
  let w = 0, h = 0;
  const resize = () => { w = haloCv.width = innerWidth; h = haloCv.height = innerHeight; };
  resize();
  window.addEventListener("resize", resize);

  function renderHalo(t) {
    requestAnimationFrame(renderHalo);
    hCtx.clearRect(0, 0, w, h);
    const cx = w * 0.5, cy = h * 0.26;
    const pulse = 1.0 + 0.06 * Math.sin(t * 0.0025);
    const rad = Math.min(w, h) * 0.24 * pulse;

    // Deep volumetric aura behind the 5D Penteract + Dual Core
    const g = hCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, "rgba(0, 229, 255, 0.22)");
    g.addColorStop(0.45, "rgba(179, 136, 255, 0.11)");
    g.addColorStop(0.75, "rgba(255, 140, 0, 0.05)");
    g.addColorStop(1, "rgba(3, 6, 13, 0)");
    hCtx.fillStyle = g;
    hCtx.beginPath();
    hCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    hCtx.fill();

    // Horizon atmospheric rim glow across the thermal ridge line
    const hy = h * 0.56;
    const hg = hCtx.createLinearGradient(0, hy - 35, 0, hy + 45);
    hg.addColorStop(0, "rgba(0, 240, 255, 0)");
    hg.addColorStop(0.5, "rgba(0, 229, 255, 0.08)");
    hg.addColorStop(1, "rgba(255, 106, 0, 0)");
    hCtx.fillStyle = hg;
    hCtx.fillRect(0, hy - 35, w, 80);
  }
  renderHalo(0);

  // 2. Zero-Overlap Right & Left Rail Alignment + Glass Opaque Polish
  function alignAllRails() {
    // Fix right-rail vertical spacing: HTOP (54px) -> 5D SAT (134px) -> NAV BTNS (268px) -> NEURAL SPINE (428px)
    const sat = document.getElementById("astra-sat-spine-v104");
    if (sat) {
      sat.style.top = "134px";
      sat.style.width = "196px";
      sat.style.background = "rgba(4, 10, 20, 0.96)";
    }

    // If ASTRA-SWARM card is open, dock it cleanly at top-center-right so it never covers SAT SPINE
    const swarm = Array.from(document.querySelectorAll("div")).find(d => d.textContent.startsWith("ASTRA-SWARM //") && d.offsetWidth < 300);
    if (swarm) {
      swarm.style.top = "54px";
      swarm.style.right = "216px";
      swarm.style.left = "auto";
      swarm.style.width = "188px";
      swarm.style.background = "rgba(4, 10, 20, 0.96)";
    }

    const gBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
    if (gBtn && gBtn.parentElement) {
      gBtn.parentElement.style.top = "268px";
    }

    const sp95 = document.getElementById("astra-spine-v95");
    if (sp95) {
      sp95.style.top = "426px";
      sp95.style.width = "196px";
      sp95.style.background = "rgba(4, 10, 20, 0.96)";
    }

    // Fix JSONS 0 top pill if needed
    const jPill = Array.from(document.querySelectorAll("div,span,button")).find(e => e.textContent.trim() === "JSONS 0");
    if (jPill) jPill.textContent = "JSONS 333";

    // Polish left-rail cards with uniform opaque glass
    Array.of("astra-ue6-v106", "astra-thermal-hud", "astra-decision-v109").forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.width = "224px";
        el.style.background = "rgba(4, 10, 20, 0.96)";
      }
    });
  }
  setTimeout(alignAllRails, 600);
  setInterval(alignAllRails, 2000);

  // 3. Add CINEMA MODE toggle inside KNOWLEDGE TRACES + DECISION
  const mountCinema = () => {
    const row = document.getElementById("v110-master-row");
    if (!row || document.getElementById("btn-cinema-111")) return;

    const cBtn = document.createElement("button");
    cBtn.id = "btn-cinema-111";
    cBtn.textContent = "CINEMA";
    cBtn.style.cssText = "flex:1;padding:3px;background:rgba(0,229,255,0.22);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;";
    cBtn.onclick = () => {
      cinemaMode = !cinemaMode;
      cBtn.textContent = cinemaMode ? "HUD ON" : "CINEMA";
      const cards = Array.of("astra-ue6-v106", "astra-thermal-hud", "astra-sat-spine-v104", "astra-spine-v95");
      cards.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.style.opacity = cinemaMode ? "0.10" : "1";
          el.style.transition = "opacity 0.25s";
        }
      });
    };
    row.appendChild(cBtn);
  };

  setTimeout(mountCinema, 1100);
  setInterval(mountCinema, 2500);
})();
