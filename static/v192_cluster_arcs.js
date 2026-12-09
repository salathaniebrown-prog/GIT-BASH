(function () {
  if (window.__ASTRA_V192_ACTIVE) return;
  window.__ASTRA_V192_ACTIVE = true;

  let arcGroup = null;
  const arcLines = Array.of();

  function buildArcs(scene) {
    if (!window.THREE || arcGroup) return;
    arcGroup = new THREE.Group();
    arcGroup.name = "astra_v192_cluster_arcs";

    const radius = 3.6;
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const end = new THREE.Vector3(Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius);
      const mid = new THREE.Vector3(end.x * 0.5, 1.4, end.z * 0.5);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.3, 0), mid, end);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
      const mat = new THREE.LineBasicMaterial({ color: 0x00ff99, transparent: true, opacity: 0.65 });
      const line = new THREE.Line(geo, mat);
      arcGroup.add(line);
      arcLines.push(line);
    }
    scene.add(arcGroup);
  }

  window.ASTRA_V192 = {
    update: function (scene) {
      buildArcs(scene);
      const tel = window.ASTRA_TELEMETRY || {};
      const nodes = Array.isArray(tel.cluster_nodes) ? tel.cluster_nodes : Array.of();
      arcLines.forEach(function (line, idx) {
        const node = nodes.at(idx) || {};
        const rtt = Number(node.rtt_ms || 12);
        if (node.online === false || rtt > 150) {
          line.material.color.setHex(0xff2a55);
        } else if (rtt > 60) {
          line.material.color.setHex(0xffaa00);
        } else {
          line.material.color.setHex(0x00ff99);
        }
      });
    }
  };

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      if (window.ASTRA_V192) window.ASTRA_V192.update(scene);
    });
  }
})();
