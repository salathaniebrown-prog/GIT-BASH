(function () {
  if (window.__ASTRA_V194_ACTIVE) return;
  window.__ASTRA_V194_ACTIVE = true;

  let hitGroup = null;
  let activeCamera = null;
  let cardEl = null;

  function ensureCard() {
    if (cardEl) return cardEl;
    cardEl = document.createElement("div");
    cardEl.id = "astra-v194-card";
    cardEl.style.cssText = "position:fixed;bottom:48px;left:10px;z-index:9999;background:rgba(10,18,30,0.92);border:1px solid #00f0ff;border-radius:6px;padding:8px 12px;font-family:monospace;font-size:11px;color:#d6fbff;display:none;min-width:210px";
    document.body.appendChild(cardEl);
    return cardEl;
  }

  function ensureAnchors(scene) {
    if (!window.THREE || hitGroup) return;
    hitGroup = new THREE.Group();
    hitGroup.name = "astra_v194_node_anchors";
    const radius = 3.6;
    const geo = new THREE.SphereGeometry(0.28, 16, 16);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius);
      mesh.userData = { nodeIndex: i };
      hitGroup.add(mesh);
    }
    scene.add(hitGroup);
  }

  window.addEventListener("pointerdown", function (ev) {
    if (!window.THREE || !hitGroup || !activeCamera) return;
    const rect = document.body.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, activeCamera);
    const hits = ray.intersectObjects(hitGroup.children, false);
    const card = ensureCard();
    if (hits.length > 0) {
      const idx = hits.at(0).object.userData.nodeIndex;
      const tel = window.ASTRA_TELEMETRY || {};
      const nodes = Array.isArray(tel.cluster_nodes) ? tel.cluster_nodes : Array.of();
      const n = nodes.at(idx) || { name: "node-" + (idx + 1), ip: "100.64.0." + (idx + 1), rtt_ms: 12, online: true };
      card.textContent = "NODE " + (idx + 1) + ": " + (n.name || "cluster") + " | IP: " + (n.ip || "LAN") + " | RTT: " + (n.rtt_ms || 0) + "ms | " + (n.online === false ? "DOWN" : "ONLINE");
      card.style.display = "block";
    } else if (ev.target && ev.target.tagName === "CANVAS") {
      card.style.display = "none";
    }
  });

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene, camera) {
      activeCamera = camera;
      ensureAnchors(scene);
    });
  }
})();
