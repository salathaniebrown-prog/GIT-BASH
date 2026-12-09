window.ASTRA_V186 = (function() {
  let beaconMesh = null;
  let lastPoll = 0;
  let healthy = true;

  function init(scene) {
    if (beaconMesh || !scene || !window.THREE) return;
    const geo = new THREE.OctahedronGeometry(0.45, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      wireframe: true
    });
    beaconMesh = new THREE.Mesh(geo, mat);
    beaconMesh.position.set(0, 1.35, 0);
    beaconMesh.userData.noCull = true;
    scene.add(beaconMesh);
  }

  function pollBundle() {
    fetch("http://localhost:8321/api/cockpit_bundle")
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(data) {
        if (!data) { healthy = false; return; }
        const flags = Array.of(
          data.vault_ok !== false,
          data.cluster_ok !== false
        );
        healthy = flags.every(Boolean);
      })
      .catch(function() { healthy = false; });
  }

  function update(scene, camera) {
    if (!beaconMesh) init(scene);
    if (!beaconMesh) return;
    const now = performance.now();
    if (now - lastPoll > 3000) {
      lastPoll = now;
      pollBundle();
    }
    beaconMesh.rotation.y += 0.02;
    beaconMesh.material.color.setHex(healthy ? 0x00ff88 : 0xff3355);
  }

  return { init: init, update: update };
})();
