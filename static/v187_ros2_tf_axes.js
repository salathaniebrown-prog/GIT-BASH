window.ASTRA_V187_TF = (function() {
  let group = null;
  let lastRpc = 0;

  function init(scene) {
    if (group || !scene || !window.THREE) return;
    group = new THREE.Group();
    const offsets = Array.of(Array.of(0, 0, 0), Array.of(1.5, 0.4, 0), Array.of(-1.5, 0.4, 0));
    offsets.forEach(function(pos) {
      const ax = new THREE.AxesHelper(0.75);
      ax.position.set(pos.at(0), pos.at(1), pos.at(2));
      ax.userData.noCull = true;
      group.add(ax);
    });
    scene.add(group);
  }

  function pollRpc() {
    fetch("http://localhost:8321/api/cockpit_bundle")
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(d) {
        if (d && group) group.rotation.y += 0.05;
      })
      .catch(function() {});
  }

  function update(scene) {
    if (!group) init(scene);
    const now = performance.now();
    if (now - lastRpc > 2500) { lastRpc = now; pollRpc(); }
  }

  return { init: init, update: update };
})();
