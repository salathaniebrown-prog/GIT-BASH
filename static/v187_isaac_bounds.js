window.ASTRA_V187_ISAAC = (function() {
  let boxHelper = null;

  function init(scene) {
    if (boxHelper || !scene || !window.THREE) return;
    const stageBox = new THREE.Box3(
      new THREE.Vector3(-8, 0, -8),
      new THREE.Vector3(8, 5, 8)
    );
    boxHelper = new THREE.Box3Helper(stageBox, 0x76b900);
    boxHelper.userData.noCull = true;
    scene.add(boxHelper);
  }

  function update(scene) {
    if (!boxHelper) init(scene);
  }

  return { init: init, update: update };
})();
