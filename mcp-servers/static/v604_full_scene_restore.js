(function () {
  if (window.__V604_SCENE__) return;
  window.__V604_SCENE__ = true;

  function bootHall() {
    if (!window.THREE || document.getElementById('v604-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'v604-canvas';
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0;';
    document.body.insertBefore(canvas, document.body.firstChild);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040b11);
    scene.fog = new THREE.FogExp2(0x040b11, 0.022);

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 1.85, 8.8);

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
    const amdMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });

    for (let i = 0; i < 12; i++) {
      const z = 5 - i * 2.1;
      Array.of(-2.8, 2.8).forEach(function (x, side) {
        if (side === 1 && i >= 1 && i <= 4) return;
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.8), rackMat);
        rack.position.set(x, 1.4, z);
        scene.add(rack);

        const led = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 2.4, 1.4),
          (side === 0 && i === 0) ? amdMat : ledMat
        );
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

    const dock = document.createElement('div');
    dock.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);width:min(95vw,710px);background:rgba(4,14,22,0.96);border:1px solid #00ffd5;border-radius:6px;padding:7px 10px;font-family:monospace;font-size:10.5px;color:#d6fff7;z-index:999999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

    const info = document.createElement('span');
    info.textContent = '15-GW HYBRID | 16x H100 + MI350P HBM3e | GLYCOL (WUE 0.00) | 24PB LVM';

    const grp = document.createElement('span');
    grp.style.cssText = 'display:inline-flex;gap:5px;';

    let gliding = true;
    const tourBtn = document.createElement('button');
    tourBtn.textContent = 'PAUSE GLIDE';
    tourBtn.style.cssText = 'background:#002b36;color:#00ffd5;border:1px solid #00bfa5;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
    tourBtn.onclick = function () { gliding = !gliding; tourBtn.textContent = gliding ? 'PAUSE GLIDE' : 'RESUME GLIDE'; };

    const commitBtn = document.createElement('button');
    commitBtn.textContent = 'GIT COMMIT';
    commitBtn.style.cssText = 'background:#003344;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    grp.appendChild(tourBtn);
    grp.appendChild(commitBtn);
    dock.appendChild(info);
    dock.appendChild(grp);
    document.body.appendChild(dock);

    let t = 0;
    function animate() {
      if (gliding) {
        t += 0.0035;
        camera.position.z = 8.8 - ((t * 4.0) % 22);
        camera.position.x = Math.sin(t * 1.5) * 0.35;
      }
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

  if (window.THREE) {
    bootHall();
  } else {
    const s = document.createElement('script');
    s.src = 'https://cloudflare.com';
    s.onload = bootHall;
    document.head.appendChild(s);
  }
})();
