(function () {
  if (window.__ASTRA_V137_ACTIVE) return;
  window.__ASTRA_V137_ACTIVE = true;

  let lastHealMs = 0;
  let healCount = 0;
  let reflexState = "NOMINAL";

  const statusBar = document.createElement("div");
  statusBar.id = "astra-v137-status";
  statusBar.style.cssText = "position:fixed;bottom:142px;right:12px;z-index:9999;background:rgba(8,14,26,0.9);border:1px solid #ff9d00;color:#ffdca8;font:10px monospace;padding:5px 9px;border-radius:6px;pointer-events:none;";
  statusBar.textContent = "V137 TRI-CORE // INIT";
  document.body.appendChild(statusBar);

  function driveWebGLArticulation(d) {
    const sc = window.scene || window.__ASTRA_SCENE || (window.THREE && window.app && window.app.scene);
    if (!sc || typeof sc.traverse !== "function") return 0;
    let driven = 0;
    const gripAngle = (Number(d.gripper_aperture) || 0.5) * 1.15;
    const torqRad = Math.min(0.85, ((Number(d.torq_nm) || 20) - 18) * 0.012);
    sc.traverse(function (obj) {
      const nm = String(obj.name || "").toLowerCase();
      if (nm.includes("arm") || nm.includes("joint") || nm.includes("h1") || nm.includes("g1") || nm.includes("torso")) {
        obj.rotation.z = Math.sin(Date.now() * 0.002) * 0.08 + torqRad;
        driven++;
      }
      if (nm.includes("grip") || nm.includes("tcp") || nm.includes("claw") || nm.includes("hand")) {
        obj.rotation.x = gripAngle;
        obj.scale.setScalar(0.92 + (Number(d.gripper_aperture) || 0.5) * 0.25);
        driven++;
      }
    });
    return driven;
  }

  async function runClosedLoopReflex(d) {
    const load = Number(d.cpu_load) || 0;
    const torq = Number(d.torq_nm) || 0;
    const now = Date.now();
    if ((torq > 68 || load > 12.5) && (now - lastHealMs > 25000)) {
      lastHealMs = now;
      reflexState = "HEAL_TRIGGERED";
      try {
        await fetch("http://localhost:8321/api/heal", { method: "POST" });
        healCount++;
      } catch (e) {
        try { await fetch("http://localhost:8321/api/heal"); healCount++; } catch (_) {}
      }
    } else if (now - lastHealMs <= 25000) {
      reflexState = "COOLDOWN";
    } else {
      reflexState = "ARMED";
    }
  }

  function declutterLabels() {
    const nodes = Array.from(document.querySelectorAll(".label, .node-label, .hud-label, span, div"));
    const placed = Array.of();
    let shifted = 0;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes.at(i);
      if (!el || el.children.length > 0) continue;
      const txt = (el.textContent || "").trim();
      if (txt.length < 4 || txt.length > 44) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 8 || r.top < 110 || r.bottom > window.innerHeight - 130) continue;
      if (r.left < 165 || r.right > window.innerWidth - 165) continue;

      let overlap = false;
      for (let j = 0; j < placed.length; j++) {
        const p = placed.at(j);
        if (Math.abs(r.left - p.left) < 78 && Math.abs(r.top - p.top) < 16) {
          overlap = true;
          break;
        }
      }
      if (overlap) {
        el.style.opacity = "0.22";
        el.style.pointerEvents = "none";
        shifted++;
      } else {
        el.style.opacity = "0.95";
        placed.push(r);
      }
    }
    return shifted;
  }

  async function tickV137() {
    try {
      const res = await fetch("http://localhost:8321/api/ros2_tf_live");
      const d = await res.json();
      const bones = driveWebGLArticulation(d);
      await runClosedLoopReflex(d);
      const culled = declutterLabels();
      statusBar.innerText = Array.of(
        "1. H1/G1 RIG: " + bones + " JOINTS LIVE",
        "2. VLA REFLEX: " + reflexState + " (HEALS:" + healCount + ")",
        "3. DECLUTTER: " + culled + " OVERLAPS MUTED"
      ).join("\n");
    } catch (e) {
      statusBar.innerText = "V137 // AWAITING :8321";
    }
  }

  setInterval(tickV137, 1400);
  tickV137();
})();
