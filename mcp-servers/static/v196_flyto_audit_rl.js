(function () {
  if (window.__ASTRA_V196_ACTIVE) return;
  window.__ASTRA_V196_ACTIVE = true;

  let activeCam = null;
  let targetCamPos = null;
  let rlRibbon = null;
  let rlMat = null;

  function initRlOverlay(scene) {
    if (!window.THREE || rlRibbon) return;
    const pts = Array.of();
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(t) * 1.4, 0.8 + Math.sin(t * 2) * 0.25, Math.sin(t) * 1.4));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    rlMat = new THREE.LineBasicMaterial({ color: 0xb469ff, transparent: true, opacity: 0.85 });
    rlRibbon = new THREE.Line(geo, rlMat);
    rlRibbon.name = "astra_v196_rl_ribbon";
    scene.add(rlRibbon);
  }

  window.addEventListener("pointerdown", function (ev) {
    if (!window.THREE || !activeCam || ev.target.tagName !== "CANVAS") return;
    const rect = document.body.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, activeCam);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const center = new THREE.Vector3(Math.cos(a) * 3.6, 0.25, Math.sin(a) * 3.6);
      if (ray.ray.distanceToPoint(center) < 0.45) {
        targetCamPos = new THREE.Vector3(center.x * 1.45, 1.85, center.z * 1.45);
        return;
      }
    }
  });

  async function triggerAudit(btn) {
    const orig = btn.textContent;
    btn.textContent = "EXPORTING...";
    try {
      let res = await fetch("http://localhost:8321/api/export_report", { method: "POST" });
      if (!res.ok) {
        res = await fetch("http://localhost:8310/rpc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "report.export", params: {} })
        });
      }
      btn.textContent = res.ok ? "SAVED MD" : "ERR";
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = orig; }, 2000);
  }

  function attachHudButtons() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v196-audit")) return;
    const css = "background:#1a1430;color:#d6a8ff;border:1px solid #b469ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const auditBtn = document.createElement("button");
    auditBtn.id = "astra-v196-audit";
    auditBtn.textContent = "EXPORT AUDIT";
    auditBtn.style.cssText = css;
    auditBtn.onclick = function () { triggerAudit(auditBtn); };

    const camBtn = document.createElement("button");
    camBtn.id = "astra-v196-cam";
    camBtn.textContent = "RESET CAM";
    camBtn.style.cssText = css;
    camBtn.onclick = function () {
      if (window.THREE) targetCamPos = new THREE.Vector3(0, 4.5, 7.5);
    };

    bar.appendChild(auditBtn);
    bar.appendChild(camBtn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene, camera) {
      activeCam = camera;
      initRlOverlay(scene);
      if (camera && targetCamPos) {
        camera.position.lerp(targetCamPos, 0.08);
        if (camera.position.distanceTo(targetCamPos) < 0.05) targetCamPos = null;
      }
      if (rlRibbon && rlMat) {
        const tel = window.ASTRA_TELEMETRY || {};
        const reward = Number(tel.rl_reward || 1.0);
        rlRibbon.rotation.y += 0.015;
        rlRibbon.position.y = Math.max(0.2, Math.min(2.0, reward * 0.4));
        rlMat.color.setHex(reward >= 0 ? 0xb469ff : 0xff2a55);
      }
    });
  }

  setInterval(attachHudButtons, 800);
})();
