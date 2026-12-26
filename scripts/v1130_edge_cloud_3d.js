(function wireV1130EdgeCloudBridge() {
  if (window.WIRED_V1130_EDGE_CLOUD) return;
  window.WIRED_V1130_EDGE_CLOUD = true;
  if (typeof THREE !== "undefined" && window.scene) {
    const bridgeGrp = new THREE.Group();
    bridgeGrp.name = "V1130_EDGE_CLOUD_BRIDGE";
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.04, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true })
    );
    ring.rotation.x = Math.PI / 2.4;
    ring.position.y = 1.6;
    bridgeGrp.add(ring);
    window.scene.add(bridgeGrp);
  }
  setInterval(() => {
    fetch("http://127.0.0").catch(() => {});
  }, 10000);
})();
