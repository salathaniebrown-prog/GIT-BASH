(() => {
  if (window.__v687SpineLeafMounted) return;
  window.__v687SpineLeafMounted = true;
  let built = false;
  setInterval(() => {
    const scene = window.scene || window.__ASTRA_SCENE__;
    if (!window.THREE || !scene || built) return;
    built = true;
    const THREE = window.THREE;
    const grp = new THREE.Group();
    grp.name = "v687_SpineLeaf_ECMP_Fabric";
    const spineMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const leafMat = new THREE.MeshBasicMaterial({ color: 0xb388ff });
    const linkMat = new THREE.LineBasicMaterial({ color: 0x00ffcc, transparent: true, opacity: 0.35 });
    const spines = [];
    for (let s = 0; s < 4; s++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.4), spineMat);
      m.position.set((s - 1.5) * 14, 15.5, 0);
      grp.add(m);
      spines.push(m.position);
    }
    for (let l = 0; l < 8; l++) {
      const lm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.1), leafMat);
      lm.position.set((l - 3.5) * 9, 11.8, 6);
      grp.add(lm);
      spines.forEach((sp) => grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([lm.position, sp]), linkMat)));
    }
    scene.add(grp);
  }, 1500);
})();
