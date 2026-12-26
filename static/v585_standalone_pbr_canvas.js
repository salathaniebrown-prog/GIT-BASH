(function () {
  if (window.__V585_PBR__) return;
  window.__V585_PBR__ = true;

  function bootPBR() {
    if (!window.THREE) return;
    if (document.getElementById('v585-pbr-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'v585-pbr-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0;pointer-events:auto;';
    document.body.insertBefore(canvas, document.body.firstChild);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050c12);
    scene.fog = new THREE.FogExp2(0x050c12, 0.024);

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 1.85, 8.8);
    camera.lookAt(0, 1.7, -8);

    window.ASTRA_SCENE = scene;
    window.ASTRA_CAMERA = camera;

    scene.add(new THREE.HemisphereLight(0xd8f3ff, 0x09131c, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(0, 14, 8);
    scene.add(key);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0c151e, metalness: 0.82, roughness: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    Array.of(-1.65, 1.65).forEach(function (x) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.02, 44),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      strip.position.set(x, 0.02, -6);
      scene.add(strip);
    });

    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x111d28, metalness: 0.78, roughness: 0.24, emissive: 0x052133, emissiveIntensity: 0.85
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00ffd5 });

    for (let i = 0; i < 12; i++) {
      const z = 5 - i * 2.1;
      Array.of(-2.8, 2.8).forEach(function (x, side) {
        if (side === 1 && i >= 1 && i <= 4) return;
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), rackMat);
        rack.position.set(x, 1.4, z);
        scene.add(rack);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 1.4), ledMat);
        led.position.set(x + (side === 0 ? 0.56 : -0.56), 1.4, z);
        scene.add(led);
      });
    }

    const rdsFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.44, 3.04, 7.64)),
      new THREE.LineBasicMaterial({ color: 0xf5c45e })
    );
    rdsFrame.position.set(3.2, 1.5, -1.2);
    scene.add(rdsFrame);

    const coldPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 40, 12),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    coldPipe.rotation.x = Math.PI / 2;
    coldPipe.position.set(-1.1, 4.4, -6);

    const hotPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 40, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6d00 })
    );
    hotPipe.rotation.x = Math.PI / 2;
    hotPipe.position.set(1.1, 4.4, -6);
    scene.add(coldPipe, hotPipe);

    let t = 0;
    function animate() {
      t += 0.004;
      camera.position.z = 8.8 - ((t * 4.0) % 22);
      camera.position.x = Math.sin(t * 1.5) * 0.35;
      camera.lookAt(0, 1.7, camera.position.z - 8);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    animate();

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function ensureThreeAndBoot() {
    if (window.THREE) {
      bootPBR();
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://cloudflare.com';
    s.onload = bootPBR;
    document.head.appendChild(s);
  }

  setTimeout(ensureThreeAndBoot, 400);
})();
