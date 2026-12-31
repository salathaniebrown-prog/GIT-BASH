(function () {
  if (window.__V584_LIVE__) return;
  window.__V584_LIVE__ = true;

  function build3DHall() {
    if (!window.THREE) return;
    const scene = window.ASTRA_SCENE || window.scene;
    if (!scene) return;
    if (scene.getObjectByName('v584_hall')) return;

    const hall = new THREE.Group();
    hall.name = 'v584_hall';

    hall.add(new THREE.HemisphereLight(0xd8f3ff, 0x09131c, 1.5));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(0, 14, 8);
    hall.add(dir);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0d161f, metalness: 0.78, roughness: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    hall.add(floor);

    Array.of(-1.65, 1.65).forEach(function (x) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.03, 42),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      strip.position.set(x, 0.03, -4);
      hall.add(strip);
    });

    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x13202c, metalness: 0.75, roughness: 0.25, emissive: 0x062538, emissiveIntensity: 0.8
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00ffd5 });

    for (let i = 0; i < 10; i++) {
      const z = 4 - i * 2.1;
      Array.of(-2.8, 2.8).forEach(function (x, side) {
        if (side === 1 && i >= 1 && i <= 4) return;
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), rackMat);
        rack.position.set(x, 1.4, z);
        hall.add(rack);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.4, 1.4), ledMat);
        led.position.set(x + (side === 0 ? 0.56 : -0.56), 1.4, z);
        hall.add(led);
      });
    }

    const rds = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.0, 7.6),
      new THREE.MeshBasicMaterial({ color: 0xf5c45e, wireframe: true })
    );
    rds.position.set(3.2, 1.5, -1.2);
    hall.add(rds);

    const coldPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 12),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    coldPipe.rotation.x = Math.PI / 2;
    coldPipe.position.set(-1.1, 4.4, -4);

    const hotPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6d00 })
    );
    hotPipe.rotation.x = Math.PI / 2;
    hotPipe.position.set(1.1, 4.4, -4);

    hall.add(coldPipe, hotPipe);
    scene.add(hall);
  }

  function mountLiveKernelBar() {
    if (document.getElementById('v584-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'v584-bar';
    bar.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(4,16,24,0.96);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#00ffd5;z-index:999999;';
    bar.textContent = 'LIVE KERNEL: CONNECTING TO :8335...';
    document.body.appendChild(bar);

    function refresh() {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          const p = d.ports || {};
          bar.textContent = 'KERNEL [' + d.governor + '] | FREE RAM: ' + d.free_mb + ' MB | TEMP: ' + d.temp_c + 'C | LOAD: ' + d.load_1m + ' | WAL STEP: ' + d.train_step + ' (LOSS ' + d.train_loss + ') | 8321:' + (p['8321'] || 'UP') + ' 8330:' + (p['8330'] || 'UP');
        })
        .catch(function () {
          bar.textContent = 'KERNEL :8335 OFFLINE - RUN STEP 3 IN TERMUX';
        });
    }
    refresh();
    setInterval(refresh, 2000);
  }

  setInterval(build3DHall, 1500);
  setTimeout(mountLiveKernelBar, 500);
})();
