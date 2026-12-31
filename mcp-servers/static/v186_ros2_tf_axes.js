window.ASTRA_V186_TF = (function() {
  let rootAxes = null;
  let lastSync = 0;

  function init(scene) {
    if (rootAxes || !scene || !window.THREE) return;
    rootAxes = new THREE.AxesHelper(1.2);
    rootAxes.position.set(-2.2, 0.1, -2.2);
    rootAxes.userData.noCull = true;
    scene.add(rootAxes);
  }

  function sync() {
    fetch("http://localhost:8321/api/cockpit_bundle")
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(d) {
        if (d && rootAxes) rootAxes.visible = d.ros2_ok !== false;
      })
      .catch(function() {});
  }

  function update(scene) {
    if (!rootAxes) init(scene);
    const now = performance.now();
    if (now - lastSync > 4000) { lastSync = now; sync(); }
  }

  return { init: init, update: update };
})();
