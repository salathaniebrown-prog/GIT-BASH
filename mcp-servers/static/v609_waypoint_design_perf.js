(function () {
  if (window.__V609_DESIGN__) return;
  window.__V609_DESIGN__ = true;

  let targetPos = null;
  let spawnedCount = 0;
  let lastFrame = performance.now();
  let fps = 60;

  function getScene() {
    if (window.ASTRA_SCENE) return window.ASTRA_SCENE;
    if (window.scene && window.scene.isScene) return window.scene;
    return null;
  }

  function getCamera() {
    if (window.ASTRA_CAMERA) return window.ASTRA_CAMERA;
    if (window.camera && window.camera.isCamera) return window.camera;
    return null;
  }

  function ensureBeacon(scene) {
    let b = scene.getObjectByName('v609_wp_beacon');
    if (!b) {
      b = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.42, 24),
        new THREE.MeshBasicMaterial({ color: 0xffcf66, side: THREE.DoubleSide })
      );
      b.name = 'v609_wp_beacon';
      b.rotation.x = -Math.PI / 2;
      b.position.y = 0.05;
      scene.add(b);
    }
    return b;
  }

  // 1. Tap-to-Command AMR Waypoint on 3D Floor
  window.addEventListener('pointerdown', function (e) {
    if (e.target.tagName !== 'CANVAS' || !window.THREE) return;
    const scene = getScene();
    const cam = getCamera();
    if (!scene || !cam) return;

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
    ray.setFromCamera(ndc, cam);
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(floorPlane, hit)) {
      const wx = Math.max(-2.1, Math.min(2.1, hit.x));
      const wz = Math.max(-15.0, Math.min(9.0, hit.z));
      targetPos = { x: wx, z: wz };
      const beacon = ensureBeacon(scene);
      beacon.position.set(wx, 0.05, wz);

      fetch('http://localhost:8335/api/v609/waypoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ x: wx, z: wz, label: 'TAP_' + wx.toFixed(1) + '_' + wz.toFixed(1) })
      }).catch(function () {});
    }
  });

  // 2. Live Design-as-You-Type 3D Mesh Spawner
  function spawnFromDesignText(text) {
    const scene = getScene();
    if (!scene || !window.THREE) return;
    const low = text.toLowerCase();
    spawnedCount += 1;
    const zSlot = 6.5 - ((spawnedCount * 1.9) % 18);
    let color = 0x00ffd5;
    let geo = new THREE.BoxGeometry(0.95, 2.5, 1.4);

    if (low.includes('mi350') || low.includes('amd')) color = 0xff2a3c;
    else if (low.includes('glycol') || low.includes('cool')) { color = 0x00e5ff; geo = new THREE.CylinderGeometry(0.28, 0.28, 2.6, 14); }
    else if (low.includes('solar') || low.includes('diesel') || low.includes('15gw')) color = 0xffaa00;
    else if (low.includes('robot') || low.includes('gmsl') || low.includes('wam')) { color = 0x76ff03; geo = new THREE.OctahedronGeometry(0.55); }

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: color, metalness: 0.75, roughness: 0.22, emissive: color, emissiveIntensity: 0.28 })
    );
    mesh.position.set((spawnedCount % 2 === 0 ? -1.9 : 1.9), 1.25, zSlot);
    scene.add(mesh);
  }

  document.addEventListener('click', function (e) {
    if (e.target && e.target.tagName === 'BUTTON' && e.target.textContent.trim() === 'APPLY UPGRADE') {
      const inp = e.target.parentElement && e.target.parentElement.querySelector('input');
      if (inp && inp.value.trim()) spawnFromDesignText(inp.value.trim());
    }
  }, true);

  // 3. Smooth Waypoint Drive + Real-Time FPS Telemetry Pill
  const perfPill = document.createElement('div');
  perfPill.id = 'v609-perf-pill';
  perfPill.style.cssText = 'position:fixed;top:148px;right:12px;background:rgba(4,14,22,0.92);border:1px solid #76ff03;border-radius:5px;padding:4px 8px;font-family:monospace;font-size:10px;color:#76ff03;z-index:999999;';
  perfPill.textContent = 'PERF: 60 FPS | WP: TAP FLOOR';
  document.body.appendChild(perfPill);

  function loop(now) {
    const dt = Math.max(1, now - lastFrame);
    lastFrame = now;
    fps = Math.round(fps * 0.9 + (1000 / dt) * 0.1);

    const scene = getScene();
    if (scene && targetPos) {
      const amr = scene.getObjectByName('v608_amr_unit');
      const beam = scene.getObjectByName('v608_gmsl_uplink');
      if (amr) {
        const dx = targetPos.x - amr.position.x;
        const dz = targetPos.z - amr.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.12) {
          amr.position.x += (dx / dist) * 0.045;
          amr.position.z += (dz / dist) * 0.045;
          amr.rotation.y = Math.atan2(-dx, -dz);
          if (beam) { beam.position.x = amr.position.x; beam.position.z = amr.position.z; }
        }
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  setInterval(function () {
    const wpLabel = targetPos ? ('(' + targetPos.x.toFixed(1) + ',' + targetPos.z.toFixed(1) + ')') : 'TAP FLOOR';
    perfPill.textContent = 'PERF: ' + fps + ' FPS | 3D NODES: +' + spawnedCount + ' | WP: ' + wpLabel;
  }, 1000);
})();
