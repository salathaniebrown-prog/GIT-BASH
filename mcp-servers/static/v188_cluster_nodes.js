window.ASTRA_V188_CLUSTER = (function() {
  let nodes = Array.of();
  let lastPoll = 0;

  function init(scene) {
    if (nodes.length > 0 || !scene || !window.THREE) return;
    const count = 5;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const geo = new THREE.SphereGeometry(0.22, 16, 16);
      const mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(angle) * 5.2, 1.1, Math.sin(angle) * 5.2);
      mesh.userData.noCull = true;
      scene.add(mesh);
      nodes.push(mesh);
    }
  }

  function pollCluster() {
    fetch("http://localhost:8321/api/cockpit_bundle")
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(d) {
        if (!d) return;
        const ok = d.cluster_ok !== false;
        nodes.forEach(function(n) {
          n.material.color.setHex(ok ? 0x22d3ee : 0xf43f5e);
        });
      })
      .catch(function() {});
  }

  function update(scene) {
    if (nodes.length === 0) init(scene);
    const now = performance.now();
    if (now - lastPoll > 3500) { lastPoll = now; pollCluster(); }
    nodes.forEach(function(n, idx) {
      n.position.y = 1.1 + Math.sin(now * 0.002 + idx) * 0.12;
    });
  }

  return { init: init, update: update };
})();
