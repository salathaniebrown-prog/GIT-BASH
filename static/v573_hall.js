(function () {
  if (window.__V573_HALL__) return;
  window.__V573_HALL__ = true;

  function rackTex() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#090e14'; x.fillRect(0, 0, 256, 512);
    for (let u = 0; u < 22; u++) {
      const y = 16 + u * 22;
      x.fillStyle = '#131d26'; x.fillRect(14, y, 228, 16);
      for (let d = 0; d < 10; d++) {
        x.fillStyle = (u + d) % 4 === 0 ? '#00ffd5' : '#19aaff';
        x.fillRect(22 + d * 14, y + 5, 8, 5);
      }
      x.fillStyle = u % 3 === 0 ? '#ffaa00' : '#00ff88';
      x.fillRect(194, y + 5, 30, 5);
    }
    return new THREE.CanvasTexture(c);
  }

  function build() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v573_hall');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v573_hall';
    window.__V573_TARGETS__ = Array.of();

    g.add(new THREE.HemisphereLight(0xd8f3ff, 0x08121a, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(0, 14, 8);
    g.add(key);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 48),
      new THREE.MeshStandardMaterial({ color: 0x0e161e, metalness: 0.8, roughness: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    g.add(floor);

    Array.of(-1.65, 1.65).forEach(px => {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.02, 42),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      led.position.set(px, 0.02, -4);
      g.add(led);
    });

    const fMat = new THREE.MeshStandardMaterial({
      map: rackTex(), metalness: 0.65, roughness: 0.25, emissive: 0x062230, emissiveIntensity: 0.75
    });
    const bMat = new THREE.MeshStandardMaterial({ color: 0x111820, metalness: 0.82, roughness: 0.25 });

    for (let i = 0; i < 10; i++) {
      const z = 4 - i * 2.1;
      Array.of(-2.8, 2.8).forEach((px, side) => {
        if (side === 1 && i >= 1 && i <= 4) return;
        const mats = side === 0
          ? Array.of(fMat, bMat, bMat, bMat, bMat, bMat)
          : Array.of(bMat, fMat, bMat, bMat, bMat, bMat);
        const r = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), mats);
        r.position.set(px, 1.4, z);
        r.userData = {
          title: 'AI RACK ' + (side === 0 ? 'L' : 'R') + (i + 1),
          info: '16x H100 | Compute + I/O Tray | 1.6Tb Switch (1TB) | BBU 100% | Coolant 19.2C -> 26.4C'
        };
        g.add(r);
        window.__V573_TARGETS__.push(r);
      });
    }

    const rds = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.0, 7.6),
      new THREE.MeshPhysicalMaterial({ color: 0x99eeff, transparent: true, opacity: 0.24, roughness: 0.08 })
    );
    rds.position.set(3.2, 1.5, -1.2);
    rds.userData = {
      title: 'INDOOR RDS MICRO-POD',
      info: '2,400 Servers Floor-to-Ceiling | Compact Coolant Loop | 68.5 kW/m2 | 3,000-Strand BDF'
    };
    g.add(rds);
    window.__V573_TARGETS__.push(rds);

    const cPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 16),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, metalness: 0.7, roughness: 0.2, emissive: 0x004d66 })
    );
    cPipe.rotation.x = Math.PI / 2;
    cPipe.position.set(-1.1, 4.4, -4);
    cPipe.userData = { title: 'CHILLED COOLANT SUPPLY', info: '18.8C | 3.4 bar | Feeds 16x H100 Cold Plates + RDS Pod' };

    const hPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 36, 16),
      new THREE.MeshStandardMaterial({ color: 0xff6d00, metalness: 0.7, roughness: 0.2, emissive: 0x4d1f00 })
    );
    hPipe.rotation.x = Math.PI / 2;
    hPipe.position.set(1.1, 4.4, -4);
    hPipe.userData = { title: 'WARM COOLANT RETURN', info: '26.4C | Routed to Honeycomb Evaporative Cooling Loop' };

    g.add(cPipe, hPipe);
    window.__V573_TARGETS__.push(cPipe, hPipe);
    s.add(g);
  }

  setTimeout(build, 700);
})();
