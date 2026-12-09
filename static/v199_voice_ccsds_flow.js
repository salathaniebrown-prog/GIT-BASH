(function () {
  if (window.__ASTRA_V199_ACTIVE) return;
  window.__ASTRA_V199_ACTIVE = true;

  const packets = Array.of();
  let pktGroup = null;
  let tPhase = 0;

  function ensurePackets(scene) {
    if (!window.THREE || pktGroup) return;
    pktGroup = new THREE.Group();
    pktGroup.name = "astra_v199_ccsds_packets";
    const geo = new THREE.SphereGeometry(0.085, 10, 10);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
      const m = new THREE.Mesh(geo, mat);
      pktGroup.add(m);
      packets.push(m);
    }
    scene.add(pktGroup);
  }

  function routeVoice(raw) {
    const cmd = String(raw || "").toLowerCase();
    if (cmd.indexOf("audit") !== -1) {
      const b = document.getElementById("astra-v196-audit");
      if (b) b.click();
    } else if (cmd.indexOf("usda") !== -1) {
      const b = document.getElementById("astra-v197-usda");
      if (b) b.click();
    } else if (cmd.indexOf("reset") !== -1 || cmd.indexOf("cam") !== -1) {
      const b = document.getElementById("astra-v196-cam");
      if (b) b.click();
    } else if (cmd.indexOf("beacon") !== -1 || cmd.indexOf("pulse") !== -1) {
      const bar = document.getElementById("astra-v190-bar");
      if (bar) {
        const btns = Array.from(bar.querySelectorAll("button"));
        const pBtn = btns.find(function (x) { return x.textContent.indexOf("BEACON") !== -1; });
        if (pBtn) pBtn.click();
      }
    }
  }

  window.ASTRA_V199 = { handleVoice: routeVoice };
  window.ASTRA_VOICE_HOOKS = window.ASTRA_VOICE_HOOKS || Array.of();
  window.ASTRA_VOICE_HOOKS.push(routeVoice);

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      ensurePackets(scene);
      if (packets.length === 0) return;
      tPhase = (tPhase + 0.018) % 1;
      const radius = 3.6;
      packets.forEach(function (pkt, idx) {
        const u = (tPhase + idx * 0.2) % 1;
        const a = (idx / 5) * Math.PI * 2;
        const ex = Math.cos(a) * radius;
        const ez = Math.sin(a) * radius;
        const mx = ex * 0.5;
        const mz = ez * 0.5;
        const inv = 1 - u;
        pkt.position.set(
          2 * inv * u * mx + u * u * ex,
          inv * inv * 0.3 + 2 * inv * u * 1.4 + u * u * 0.25,
          2 * inv * u * mz + u * u * ez
        );
      });
    });
  }
})();
