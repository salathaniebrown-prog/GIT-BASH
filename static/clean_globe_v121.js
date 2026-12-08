(() => {
  if (window.__astraCleanGlobeV121) return;
  window.__astraCleanGlobeV121 = true;

  let globePure = false;

  // 1. Add ONE-TAP "PURE GLOBE" Toggle Button at Top-Right (restores v=86 unobstructed view anytime)
  const topBtn = document.createElement("button");
  topBtn.id = "btn-pure-globe-121";
  topBtn.textContent = "PURE GLOBE";
  topBtn.style.cssText = "position:fixed;top:54px;right:12px;z-index:50;padding:4px 9px;background:rgba(4,12,24,0.95);border:1px solid #00e5ff;color:#84ffff;font-family:monospace;font-size:9.5px;font-weight:bold;border-radius:4px;cursor:pointer;box-shadow:0 0 10px rgba(0,229,255,0.25);";
  document.body.appendChild(topBtn);

  const extraIds = Array.of(
    "astra-ue6-v106",
    "astra-thermal-hud",
    "astra-decision-v109",
    "astra-sat-spine-v104",
    "astra-sim2real-v115"
  );

  topBtn.onclick = () => {
    globePure = !globePure;
    topBtn.textContent = globePure ? "SHOW UPGRADES" : "PURE GLOBE";
    topBtn.style.borderColor = globePure ? "#ffd740" : "#00e5ff";
    topBtn.style.color = globePure ? "#ffe57f" : "#84ffff";
    extraIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = globePure ? "none" : "block";
    });
  };

  // 2. Make the 3D Earth Globe Crystal Clear & Keep All Upgrades Compact + Scrollable
  function clarifyScene() {
    // Strip heavy full-screen 2D canvas haze & floating text so the 3D WebGL Globe pops like v=86
    Array.from(document.querySelectorAll("canvas")).forEach(c => {
      const z = c.style.zIndex;
      if (z === "6" || z === "7" || z === "8" || z === "9" || z === "10" || z === "11") {
        c.style.opacity = "0.14";
        c.style.filter = "none";
      }
      // Keep only the crisp 7-DoF Gripper Reticle (zIndex 12) sharp without text clutter
      if (z === "12") {
        c.style.opacity = "0.85";
      }
    });

    // Make Right-Side EMBODIED SIM-TO-REAL + OPENVLA + JETSON + REFLEX a clean scrollable card
    const s2r = document.getElementById("astra-sim2real-v115");
    if (s2r) {
      s2r.style.top = "365px";
      s2r.style.right = "12px";
      s2r.style.width = "198px";
      s2r.style.maxHeight = "235px";
      s2r.style.overflowY = "auto";
      s2r.style.background = "rgba(4, 10, 20, 0.94)";
    }

    // Shift 5D SAT + MANIFEST SPINE cleanly below the PURE GLOBE button
    const sat = document.getElementById("astra-sat-spine-v104");
    if (sat) {
      sat.style.top = "84px";
      sat.style.right = "12px";
      sat.style.width = "198px";
      sat.style.background = "rgba(4, 10, 20, 0.94)";
    }

    // Position GLOBAL / GSO FOCUS buttons neatly between SAT SPINE and SIM-TO-REAL
    const gBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.trim() === "GLOBAL");
    if (gBtn && gBtn.parentElement) {
      gBtn.parentElement.style.top = "215px";
    }

    // Keep Left-Side upgrade cards slim so the central 3D Earth Globe has wide breathing room
    Array.of("astra-ue6-v106", "astra-thermal-hud", "astra-decision-v109").forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.width = "205px";
        el.style.background = "rgba(4, 10, 20, 0.94)";
      }
    });
  }

  setTimeout(clarifyScene, 500);
  setInterval(clarifyScene, 1800);
})();
