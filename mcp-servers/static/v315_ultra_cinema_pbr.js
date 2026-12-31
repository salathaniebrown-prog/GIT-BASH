(function() {
  function bootUltra3D() {
    if (!window.THREE) { setTimeout(bootUltra3D, 150); return; }
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    const old = document.getElementById("astra-pbr-v308");
    if (old) old.remove();

    const canvas = document.createElement("canvas");
    canvas.id = "astra-pbr-v315";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;pointer-events:auto;";
    document.body.prepend(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02050a);
    scene.fog = new THREE.FogExp2(0x02050a, 0.013);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x04101d);
    const envBox = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.BackSide }));
    const envGold = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffb700 }));
    envGold.position.set(-6, 6, -4);
    envScene.add(envBox, envGold);
    scene.environment = pmrem.fromScene(envScene).texture;

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 400);
    camera.position.set(0, 8.2, 21.5);

    scene.add(new THREE.AmbientLight(0x0c2238, 1.2));
    const keyLight = new THREE.DirectionalLight(0x66f7ff, 3.2);
    keyLight.position.set(14, 24, 16);
    const goldRim = new THREE.PointLight(0xffaa00, 4.0, 50);
    goldRim.position.set(-9, 9, -6);
    scene.add(keyLight, goldRim);

    const titaniumMat = new THREE.MeshStandardMaterial({ color: 0xb8cde0, metalness: 0.96, roughness: 0.14, envMapIntensity: 1.8 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x101720, metalness: 0.88, roughness: 0.28, envMapIntensity: 1.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcc33, metalness: 0.98, roughness: 0.1, emissive: 0x663800, emissiveIntensity: 0.7, envMapIntensity: 2.0 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00f5ff, emissiveIntensity: 2.8, roughness: 0.05 });
    const addCyan = new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const addGold = new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    const ray1 = new THREE.Mesh(new THREE.ConeGeometry(7.5, 28, 32, 1, true), addCyan);
    ray1.position.set(0, 12, -2);
    const ray2 = new THREE.Mesh(new THREE.ConeGeometry(5.0, 22, 24, 1, true), addGold);
    ray2.position.set(-6.2, 10, -2.5);
    scene.add(ray1, ray2);
    const unitree = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.82, 2.5, 20), titaniumMat);
    torso.position.y = 3.8;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.35, 1.28), carbonMat);
    chest.position.set(0, 4.2, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 28), titaniumMat);
    head.position.set(0, 5.75, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.45), visorMat);
    visor.position.set(0, 5.8, 0.5);
    const visorHalo = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.48, 0.68), addCyan);
    visorHalo.position.copy(visor.position);
    unitree.add(torso, chest, head, visor, visorHalo, new THREE.AxesHelper(2.2));

    const armGroup = new THREE.Group();
    armGroup.position.set(1.55, 4.75, 0);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 1.75, 14), titaniumMat);
    upperArm.position.y = -0.85;
    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 1.65, 14), carbonMat);
    foreArm.position.set(0, -1.9, 0.48);
    foreArm.rotation.x = -0.65;
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 15, 8), visorMat);
    laser.position.set(0, -2.55, 7.2);
    laser.rotation.x = Math.PI / 2;
    const tcpTF = new THREE.AxesHelper(1.2);
    tcpTF.position.set(0, -2.15, 1.05);
    armGroup.add(upperArm, foreArm, laser, tcpTF);
    unitree.add(armGroup);

    Array.of(-0.52, 0.52).forEach(lx => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.22, 2.5, 14), titaniumMat);
      leg.position.set(lx, 1.25, 0);
      unitree.add(leg);
    });
    scene.add(unitree);

    const coreGroup = new THREE.Group();
    coreGroup.position.set(-6.2, 5.3, -2.5);
    const icoSolid = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), goldMat);
    const icoWire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), new THREE.MeshBasicMaterial({ color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.42 }));
    const tessOuter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), new THREE.MeshBasicMaterial({ color: 0xffcc33, wireframe: true, transparent: true, opacity: 0.28 }));
    coreGroup.add(icoSolid, icoWire, new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 2), addGold), tessOuter);
    scene.add(coreGroup);

    const planetGroup = new THREE.Group();
    planetGroup.position.set(7.2, 6.6, -5.5);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1.95, 36, 36), new THREE.MeshStandardMaterial({ color: 0x1565a8, metalness: 0.45, roughness: 0.35, emissive: 0x051d36, emissiveIntensity: 0.6 }));
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.4, 64), new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.5 }));
    ring1.rotation.x = 1.18;
    planetGroup.add(planet, ring1);
    scene.add(planetGroup);

    const satGroup = new THREE.Group();
    const orbitRing = new THREE.Mesh(new THREE.RingGeometry(11.2, 11.34, 72), new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.35 }));
    orbitRing.rotation.x = Math.PI / 2.3;
    satGroup.add(orbitRing);
    const satNodes = Array.of();
    for (let s = 0; s < 5; s++) {
      const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00cc99, emissiveIntensity: 1.8, metalness: 0.9, roughness: 0.1 }));
      const ang = (s / 5) * Math.PI * 2;
      sat.position.set(Math.cos(ang) * 11.25, Math.sin(ang) * 2.2, Math.sin(ang) * 11.25);
      satGroup.add(sat);
      satNodes.push(sat);
    }
    scene.add(satGroup);
    const fanCount = 5000, cols = 100, rows = 50;
    const fanMesh = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.055, 0.38, 5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x004466, emissiveIntensity: 0.75, metalness: 0.75, roughness: 0.2 }),
      fanCount
    );
    const dummy = new THREE.Object3D(), tmpColor = new THREE.Color();
    scene.add(fanMesh);

    const lockReticle = new THREE.Group();
    const lockOuter = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.62, 32), new THREE.MeshBasicMaterial({ color: 0xffaa00, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    const lockInner = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.18, 6), new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    lockReticle.add(lockOuter, lockInner);
    lockReticle.visible = false;
    scene.add(lockReticle);

    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), targets = Array.of();
    function reg(obj, meta) {
      obj.traverse(ch => { if (ch.isMesh) { ch.userData.meta = meta; targets.push(ch); } });
    }
    reg(unitree, { id: "UNITREE-H1 // OPENVLA", role: "7-DoF Reflex & TCP Unit", pos: new THREE.Vector3(0, 4.4, 8.2), look: new THREE.Vector3(0, 3.9, 0), obj: unitree, sc: 1.4, stats: "TORQUE:98.4% | TCP:READY" });
    reg(coreGroup, { id: "18-NODE GOLDEN CORE", role: "Sovereign Vault & 4D Tesseract", pos: new THREE.Vector3(-6.2, 5.8, 3.6), look: new THREE.Vector3(-6.2, 5.3, -2.5), obj: coreGroup, sc: 1.7, stats: "CORES:18+12 | SHA-256 LOCK" });
    reg(planetGroup, { id: "KEPLER-452B // ANCHOR", role: "Deep-Space Telemetry", pos: new THREE.Vector3(7.2, 7.2, 1.6), look: new THREE.Vector3(7.2, 6.6, -5.5), obj: planetGroup, sc: 2.1, stats: "ORBIT:384.8D | SIG:99.2%" });
    satNodes.forEach((sat, idx) => reg(sat, { id: "5D-SAT-0" + (idx + 1) + " // LEO", role: "CCSDS 10G Downlink", dyn: sat, obj: sat, sc: 0.65, stats: "ALT:418KM | 10Gbps | 11ms" }));

    const oldInsp = document.getElementById("astra-inspector-v312");
    if (oldInsp) oldInsp.remove();
    const card = document.createElement("div");
    card.style.cssText = "position:fixed;bottom:52px;left:10px;z-index:9999;background:rgba(3,10,18,0.88);border:1px solid #00f5ff;border-radius:8px;padding:8px 11px;color:#e0fbff;font-family:monospace;font-size:10px;max-width:265px;backdrop-filter:blur(6px);";
    card.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;'><b id='i-t' style='color:#00f5ff;'>ASTRA v315 // ULTRA PBR</b><button id='i-r' style='background:#00f5ff;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;margin-left:8px;'>RESET</button></div><div id='i-d' style='color:#88c8d8;margin-top:3px;'>Tap Unitree, Core, Planet or Sats</div><div id='i-s' style='color:#ffaa00;margin-top:3px;'>HDRI PBR + 5K THERMAL FANS</div>";
    document.body.appendChild(card);

    let active = null, camPos = null, camLook = new THREE.Vector3(0, 3.2, 0), suffix = "";
    const defLook = new THREE.Vector3(0, 3.2, 0);
    setInterval(() => {
      fetch("http://localhost:8325/api/sovereign_v307").then(r => r.json()).then(d => {
        suffix = " | FREE:" + d.ram_free_mb + "MB";
        if (active) document.getElementById("i-s").textContent = active.stats + suffix;
      }).catch(() => {});
    }, 4000);

    document.getElementById("i-r").onclick = e => {
      e.stopPropagation(); active = null; camPos = null; lockReticle.visible = false; camLook.copy(defLook);
      document.getElementById("i-t").textContent = "ASTRA v315 // ULTRA PBR";
      document.getElementById("i-d").textContent = "Tap Unitree, Core, Planet or Sats";
      document.getElementById("i-s").textContent = "HDRI PBR + 5K THERMAL FANS" + suffix;
    };

    let drag = false, prevX = 0, yaw = 0, dx = 0, dy = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; prevX = e.clientX; dx = e.clientX; dy = e.clientY; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => { if (drag) { yaw += (e.clientX - prevX) * 0.006; prevX = e.clientX; } });
    canvas.addEventListener("pointerup", e => {
      if (Math.hypot(e.clientX - dx, e.clientY - dy) > 8) return;
      const r = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0 && hits[0].object.userData.meta) {
        active = hits[0].object.userData.meta;
        document.getElementById("i-t").textContent = active.id;
        document.getElementById("i-d").textContent = active.role;
        document.getElementById("i-s").textContent = active.stats + suffix;
        lockReticle.visible = true;
        lockReticle.scale.setScalar(active.sc || 1);
        if (!active.dyn) { camPos = active.pos.clone(); camLook.copy(active.look); }
      }
    });

    
    window.addEventListener("astra-topo-toggle", e => {
      const w = !!(e.detail && e.detail.wire);
      titaniumMat.wireframe = w;
      carbonMat.wireframe = w;
      goldMat.wireframe = w;
    });

    
    const radarRing = new THREE.Group();
    Array.of(4, 8, 12, 16).forEach(rad => {
      const rMesh = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.05, rad + 0.05, 64),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
      );
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.y = -0.35;
      radarRing.add(rMesh);
    });
    scene.add(radarRing);

    let camPreset = 0;
    window.addEventListener("astra-cmd-cam", () => {
      camPreset = (camPreset + 1) % 4;
      active = null; lockReticle.visible = false;
      if (camPreset === 0) { camPos = null; camLook.copy(defLook); }
      if (camPreset === 1) { camPos = new THREE.Vector3(0, 4.5, 8.2); camLook.set(0, 3.8, 0); }
      if (camPreset === 2) { camPos = new THREE.Vector3(-6.2, 5.8, 3.6); camLook.set(-6.2, 5.3, -2.5); }
      if (camPreset === 3) { camPos = new THREE.Vector3(0, 24, 0.1); camLook.set(0, 0, 0); }
    });
    window.addEventListener("astra-cmd-radar", () => { radarRing.visible = !radarRing.visible; });
    window.addEventListener("astra-cmd-fans", () => { fanMesh.visible = !fanMesh.visible; });

    
    window.addEventListener("astra-pbr-apply", e => {
      const p = e.detail || {};
      if (typeof p.metalness === "number") titaniumMat.metalness = p.metalness;
      if (typeof p.roughness === "number") titaniumMat.roughness = p.roughness;
      if (p.emissive) visorMat.emissive.setHex(parseInt(p.emissive, 16));
      titaniumMat.needsUpdate = true;
      visorMat.needsUpdate = true;
    });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.018;
      if (active && active.dyn) {
        const wp = new THREE.Vector3(); active.dyn.getWorldPosition(wp);
        camera.position.lerp(wp.clone().add(new THREE.Vector3(0, 1.4, 3.6)), 0.08);
        camera.lookAt(wp);
      } else if (camPos) {
        camera.position.lerp(camPos, 0.08); camera.lookAt(camLook);
      } else {
        camera.position.lerp(new THREE.Vector3(Math.sin(yaw + Math.sin(t * 0.14) * 0.28) * 21.5, 8.2, Math.cos(yaw + Math.sin(t * 0.14) * 0.28) * 21.5), 0.08);
        camera.lookAt(defLook);
      }
      if (active && active.obj && lockReticle.visible) {
        const tp = new THREE.Vector3(); active.obj.getWorldPosition(tp);
        lockReticle.position.copy(tp); lockReticle.lookAt(camera.position);
        lockOuter.rotation.z += 0.025; lockInner.rotation.z -= 0.04;
      }
      unitree.position.y = Math.sin(t * 1.4) * 0.16;
      armGroup.rotation.x = Math.sin(t * 1.1) * 0.14;
      coreGroup.rotation.y += 0.012; icoWire.rotation.x -= 0.008;
      tessOuter.rotation.x += 0.007; tessOuter.rotation.z -= 0.009;
      planet.rotation.y += 0.005; satGroup.rotation.y += 0.006;
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c - cols / 2) * 0.42, z = (r - rows / 2) * 0.42;
          const w = Math.sin(x * 0.35 + t * 2.2) * Math.cos(z * 0.35 + t * 1.8) * 0.58;
          dummy.position.set(x, -0.6 + w, z);
          dummy.rotation.set(w * 0.6, t * 0.5, w * 0.4);
          dummy.updateMatrix();
          fanMesh.setMatrixAt(i, dummy.matrix);
          tmpColor.setHSL(0.53 - ((w + 0.58) / 1.16) * 0.42, 0.95, 0.52);
          fanMesh.setColorAt(i, tmpColor);
          i++;
        }
      }
      fanMesh.instanceMatrix.needsUpdate = true;
      if (fanMesh.instanceColor) fanMesh.instanceColor.needsUpdate = true;
      renderer.render(scene, camera);
    }
    animate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootUltra3D);
  else bootUltra3D();
})();
