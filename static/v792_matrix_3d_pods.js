(function () {
  if (window.__v792MatrixPodsLoaded) return;
  window.__v792MatrixPodsLoaded = true;

  let podGroup = null;
  let pulsePhase = 0;

  function resolveScene() {
    if (window.scene && window.scene.isScene) return window.scene;
    if (window.astraScene && window.astraScene.isScene) return window.astraScene;
    return null;
  }

  function clearGroup(THREE, group) {
    while (group.children.length > 0) {
      const child = group.children.pop();
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(function (m) { m.dispose(); });
        } else {
          child.material.dispose();
        }
      }
    }
  }

  function buildPod(THREE, opts) {
    const height = Math.max(0.8, opts.height);
    const geo = new THREE.BoxGeometry(0.9, height, 0.9);
    const mat = new THREE.MeshStandardMaterial({
      color: opts.color,
      emissive: opts.emissive,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.25,
      transparent: true,
      opacity: 0.92
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(opts.x, height * 0.5, opts.z);
    mesh.userData = opts.meta;

    const ringGeo = new THREE.RingGeometry(0.62, 0.78, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: opts.emissive,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(opts.x, height + 0.18, opts.z);
    ring.userData = { isBeaconRing: true, baseY: height + 0.18 };

    return { mesh: mesh, ring: ring };
  }

  async function sync3DPods() {
    const THREE = window.THREE;
    const scene = resolveScene();
    if (!THREE || !scene) return;

    if (!podGroup) {
      podGroup = new THREE.Group();
      podGroup.name = "v792_compute_matrix_pods";
      scene.add(podGroup);
    }

    try {
      const res = await fetch("http://localhost:8395/api/matrix", { cache: "no-store" });
      const data = await res.json();
      const hwList = Array.isArray(data.on_prem_workstations) ? data.on_prem_workstations : Array.of();
      const vmList = Array.isArray(data.cloud_vms) ? data.cloud_vms : Array.of();

      clearGroup(THREE, podGroup);

      hwList.forEach(function (hw, idx) {
        const vram = Number(hw.vram_gb || 96);
        const h = Math.min(7.5, Math.max(1.1, vram / 85.0));
        const pod = buildPod(THREE, {
          x: -7.5 + idx * 2.1,
          z: -6.5,
          height: h,
          color: 0x004d66,
          emissive: 0x00f0ff,
          meta: { type: "ON_PREM_GPU", label: hw.name, vram_gb: vram, usd: hw.prebuilt_usd }
        });
        podGroup.add(pod.mesh);
        podGroup.add(pod.ring);
      });

      vmList.forEach(function (vm, idx) {
        const burn = Number(vm.hr_usd || 100);
        const h = Math.min(8.5, Math.max(1.2, burn / 45.0));
        const pod = buildPod(THREE, {
          x: -7.5 + idx * 2.1,
          z: 6.5,
          height: h,
          color: 0x4a2c00,
          emissive: 0xffab00,
          meta: { type: "CLOUD_VM", label: vm.instance, hr_usd: burn, vram_gb: vm.vram_gb }
        });
        podGroup.add(pod.mesh);
        podGroup.add(pod.ring);
      });
    } catch (e) {
      return;
    }
  }

  function animateBeacons() {
    requestAnimationFrame(animateBeacons);
    if (!podGroup) return;
    pulsePhase += 0.04;
    const scale = 1.0 + Math.sin(pulsePhase) * 0.14;
    podGroup.children.forEach(function (obj) {
      if (obj.userData && obj.userData.isBeaconRing) {
        obj.scale.set(scale, scale, 1.0);
        obj.rotation.z += 0.015;
      }
    });
  }

  setTimeout(sync3DPods, 1200);
  setInterval(sync3DPods, 10000);
  animateBeacons();
})();
