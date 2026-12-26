(function() {
  function boot3DPBR() {
    if (!window.THREE) {
      const s = document.createElement("script");
      s.src = "https://unpkg.com";
      s.onload = initScene;
      document.head.appendChild(s);
    } else {
      initScene();
    }
  }

  function initScene() {
    document.querySelectorAll("canvas").forEach(c => {
      if (c.id !== "astra-pbr-v308") c.style.display = "none";
    });

    let canvas = document.getElementById("astra-pbr-v308");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "astra-pbr-v308";
      canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;pointer-events:auto;";
      document.body.prepend(canvas);
    }

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02060c);
    scene.fog = new THREE.FogExp2(0x02060c, 0.016);

    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 300);
    camera.position.set(0, 8.5, 22);
    camera.lookAt(0, 2.5, 0);

    // Three-Point Cinematic PBR Lighting
    scene.add(new THREE.AmbientLight(0x102840, 1.4));
    const keyLight = new THREE.DirectionalLight(0x00f0ff, 2.8);
    keyLight.position.set(14, 22, 16);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xffaa00, 3.2, 45);
    rimLight.position.set(-10, 10, -8);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0x00ffcc, 2.5, 30);
    coreLight.position.set(0, 4, 2);
    scene.add(coreLight);

    // PBR Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x9fb4c7, metalness: 0.92, roughness: 0.18, emissive: 0x051824, emissiveIntensity: 0.4
    });
    const darkCarbonMat = new THREE.MeshStandardMaterial({
      color: 0x121922, metalness: 0.85, roughness: 0.32
    });
    const goldCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffc83b, metalness: 0.96, roughness: 0.12, emissive: 0x663d00, emissiveIntensity: 0.65
    });
    const cyanHoloMat = new THREE.MeshBasicMaterial({
      color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.32
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x00ffff, emissive: 0x00f0ff, emissiveIntensity: 2.2, roughness: 0.05
    });

    // 1. Shaded 3D Titanium Unitree Humanoid + OpenVLA Arm
    const unitree = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 3.2, 16), titaniumMat);
    torso.position.y = 3.6;
    unitree.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.25), darkCarbonMat);
    chestPlate.position.set(0, 4.1, 0.15);
    unitree.add(chestPlate);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), titaniumMat);
    head.position.set(0, 5.85, 0);
    unitree.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.45), visorMat);
    visor.position.set(0, 5.9, 0.52);
    unitree.add(visor);

    // Articulated OpenVLA 7-DoF Right Arm + TCP Laser
    const armGroup = new THREE.Group();
    armGroup.position.set(1.55, 4.7, 0);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.8, 12), titaniumMat);
    upperArm.position.y = -0.8;
    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.7, 12), darkCarbonMat);
    foreArm.position.set(0, -1.9, 0.5);
    foreArm.rotation.x = -0.65;
    const laserGeom = new THREE.CylinderGeometry(0.025, 0.025, 14, 8);
    const laserBeam = new THREE.Mesh(laserGeom, visorMat);
    laserBeam.position.set(0, -2.5, 6.8);
    laserBeam.rotation.x = Math.PI / 2;
    armGroup.add(upperArm, foreArm, laserBeam);
    unitree.add(armGroup);

    // Legs
    Array.of(-0.55, 0.55).forEach(xOff => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 2.8, 12), titaniumMat);
      leg.position.set(xOff, 1.4, 0);
      unitree.add(leg);
    });
    scene.add(unitree);

    // 2. 18-Node Golden Icosahedral Core + Holo Shell
    const coreGroup = new THREE.Group();
    coreGroup.position.set(-5.8, 5.2, -2.5);
    const icoSolid = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), goldCoreMat);
    const icoWire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), cyanHoloMat);
    coreGroup.add(icoSolid, icoWire);
    scene.add(coreGroup);

    // 3. Dual-Ring Kepler-452b Exoplanet
    const planetGroup = new THREE.Group();
    planetGroup.position.set(6.8, 6.5, -5.5);
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x1b6ca8, metalness: 0.35, roughness: 0.45, emissive: 0x062038, emissiveIntensity: 0.5
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1.9, 32, 32), planetMat);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff, metalness: 0.8, roughness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 0.55
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.4, 48), ringMat);
    ring.rotation.x = 1.18;
    planetGroup.add(planet, ring);
    scene.add(planetGroup);

    // 4. 5,000-Fan Instanced 3D Airflow Mesh (1 Single GPU Draw Call)
    const fanCount = 5000;
    const coneGeom = new THREE.ConeGeometry(0.055, 0.36, 5);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff, emissive: 0x006688, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.2
    });
    const fanMesh = new THREE.InstancedMesh(coneGeom, coneMat, fanCount);
    const dummy = new THREE.Object3D();
    const cols = 100, rows = 50;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set((c - cols / 2) * 0.42, -0.5, (r - rows / 2) * 0.42);
        dummy.updateMatrix();
        fanMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    scene.add(fanMesh);

    // 5. ROS2 / RViz2 3D TF Coordinate Gizmos (base_link + OpenVLA TCP)
    const baseTF = new THREE.AxesHelper(2.4);
    baseTF.position.set(0, 0.1, 0);
    unitree.add(baseTF);

    const tcpTF = new THREE.AxesHelper(1.3);
    tcpTF.position.set(0, -2.1, 1.1);
    armGroup.add(tcpTF);

    // 6. 5D Sat Manifest Orbital Ring + 5 Telemetry Satellites
    const satGroup = new THREE.Group();
    const orbitRing = new THREE.Mesh(
      new THREE.RingGeometry(10.8, 10.92, 64),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    orbitRing.rotation.x = Math.PI / 2.3;
    satGroup.add(orbitRing);

    const satNodes = Array.of();
    for (let s = 0; s < 5; s++) {
      const sat = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00aa88, emissiveIntensity: 1.5, metalness: 0.9, roughness: 0.1 })
      );
      const ang = (s / 5) * Math.PI * 2;
      sat.position.set(Math.cos(ang) * 10.85, Math.sin(ang) * 2.1, Math.sin(ang) * 10.85);
      satGroup.add(sat);
      satNodes.push(sat);
    }
    scene.add(satGroup);

    // 9. v314 Native Three.js Additive Volumetric Bloom Halos (100% Offline, Zero External Shaders)
    const haloMatCyan = new THREE.MeshBasicMaterial({
      color: 0x00f5ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const haloMatGold = new THREE.MeshBasicMaterial({
      color: 0xffb700, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const visorHalo = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.52, 0.72), haloMatCyan);
    visorHalo.position.copy(visor.position);
    unitree.add(visorHalo);

    const laserHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 14, 8), haloMatCyan);
    laserHalo.position.copy(laserBeam.position);
    laserHalo.rotation.copy(laserBeam.rotation);
    armGroup.add(laserHalo);

    const coreHalo = new THREE.Mesh(new THREE.IcosahedronGeometry(2.75, 2), haloMatGold);
    coreGroup.add(coreHalo);


    // 7. v312 Raycaster Tap-to-Inspect + Smooth Camera Fly-To + Live Node Stats
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const inspectTargets = Array.of();

    function registerInspectable(obj, meta) {
      obj.traverse(child => {
        if (child.isMesh) {
          child.userData.inspectMeta = meta;
          inspectTargets.push(child);
        }
      });
    }

    registerInspectable(unitree, {
      id: "UNITREE-H1 // OPENVLA-7B",
      role: "7-DoF Teleop & VLA Reflex Unit",
      pos: new THREE.Vector3(0, 4.2, 8.2),
      look: new THREE.Vector3(0, 3.8, 0),
      stats: "TORQUE: 98.4% | TCP: GRASP_READY | TF: /base_link"
    });

    registerInspectable(coreGroup, {
      id: "18-NODE GOLDEN ICOSAHEDRON",
      role: "Alstra Sovereign Compute & Vault Core",
      pos: new THREE.Vector3(-5.8, 5.8, 3.8),
      look: new THREE.Vector3(-5.8, 5.2, -2.5),
      stats: "CORES: 18+12 DUAL | HASH: SHA-256 LOCK | 60FPS"
    });

    registerInspectable(planetGroup, {
      id: "KEPLER-452B // EXOPLANET",
      role: "Deep-Space Telemetry Anchor",
      pos: new THREE.Vector3(6.8, 7.2, 1.8),
      look: new THREE.Vector3(6.8, 6.5, -5.5),
      stats: "ORBIT: 384.8D | RING: DUAL-ION | SIGNAL: 99.2%"
    });

    satNodes.forEach((sat, idx) => {
      registerInspectable(sat, {
        id: "5D-SAT-0" + (idx + 1) + " // LEO MESH",
        role: "Orbital Relay & CCSDS 10G Downlink",
        dynamicObj: sat,
        stats: "ALT: 418KM | LINK: 10Gbps | LATENCY: 11ms"
      });
    });

    // Compact Live Node Inspector HUD (Bottom-Left, Single-Screen Safe)
    const inspCard = document.createElement("div");
    inspCard.id = "astra-inspector-v312";
    inspCard.style.cssText = "position:fixed;bottom:52px;left:10px;z-index:9999;background:rgba(4,12,22,0.88);border:1px solid #00f0ff;border-radius:8px;padding:8px 11px;color:#e0fbff;font-family:monospace;font-size:10px;max-width:255px;backdrop-filter:blur(6px);";
    inspCard.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;'>" +
      "<b id='insp-title' style='color:#00f0ff;'>TAP 3D NODE TO INSPECT</b>" +
      "<button id='insp-reset' style='background:#00f0ff;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;margin-left:8px;'>RESET CAM</button>" +
      "</div>" +
      "<div id='insp-role' style='color:#88c8d8;margin-top:3px;'>Unitree H1 | 18-Node Core | 5D Sats</div>" +
      "<div id='insp-stats' style='color:#ffaa00;margin-top:3px;'>5,000-FAN AIRFLOW: ACTIVE</div>";
    document.body.appendChild(inspCard);

    let activeMeta = null;
    let camTargetPos = null;
    let camLookAt = new THREE.Vector3(0, 3.0, 0);
    const defaultLook = new THREE.Vector3(0, 3.0, 0);

    document.getElementById("insp-reset").onclick = function(e) {
      e.stopPropagation();
      activeMeta = null;
      camTargetPos = null;
      camLookAt.copy(defaultLook);
      document.getElementById("insp-title").textContent = "ORBIT VIEW // SOVEREIGN";
      document.getElementById("insp-role").textContent = "Tap any 3D mesh to zoom & inspect";
      document.getElementById("insp-stats").textContent = "5,000-FAN AIRFLOW: ACTIVE";
    };


    // 8. v313 Cinema-Grade UnrealBloomPass Post-Processing Pipeline
    let composer = null;
    let bloomPass = null;
    let bloomEnabled = true;

    if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass) {
      composer = new THREE.EffectComposer(renderer);
      const renderPass = new THREE.RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.15,
        0.55,
        0.72
      );
      composer.addPass(bloomPass);

      const bloomBtn = document.createElement("button");
      bloomBtn.id = "bloom-toggle-v313";
      bloomBtn.textContent = "BLOOM: ON";
      bloomBtn.style.cssText = "background:#ffaa00;color:#000;border:none;border-radius:4px;padding:2px 6px;font-weight:bold;margin-left:6px;";
      bloomBtn.onclick = function(e) {
        e.stopPropagation();
        bloomEnabled = !bloomEnabled;
        bloomPass.enabled = bloomEnabled;
        bloomBtn.textContent = bloomEnabled ? "BLOOM: ON" : "BLOOM: OFF";
        bloomBtn.style.background = bloomEnabled ? "#ffaa00" : "#334455";
      };
      const resetBtn = document.getElementById("insp-reset");
      if (resetBtn && resetBtn.parentNode) {
        resetBtn.parentNode.appendChild(bloomBtn);
      }
    }

    let downX = 0, downY = 0;
    canvas.addEventListener("pointerdown", e => { downX = e.clientX; downY = e.clientY; });
    canvas.addEventListener("pointerup", e => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(inspectTargets, false);
      if (hits.length > 0 && hits[0].object.userData.inspectMeta) {
        activeMeta = hits[0].object.userData.inspectMeta;
        document.getElementById("insp-title").textContent = activeMeta.id;
        document.getElementById("insp-role").textContent = activeMeta.role;
        document.getElementById("insp-stats").textContent = activeMeta.stats;
        if (!activeMeta.dynamicObj) {
          camTargetPos = activeMeta.pos.clone();
          camLookAt.copy(activeMeta.look);
        }
        fetch("http://localhost:8325/api/sovereign_v307")
          .then(r => r.json())
          .then(d => {
            if (activeMeta) {
              document.getElementById("insp-stats").textContent = activeMeta.stats + " | FREE:" + d.ram_free_mb + "MB";
            }
          }).catch(() => {});
      }
    });



    // Touch / Drag Orbit Control
    let drag = false, prevX = 0, camYaw = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; prevX = e.clientX; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      camYaw += (e.clientX - prevX) * 0.006;
      prevX = e.clientX;
    });

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.018;

      // Orbit or Smooth Raycast Fly-To Zoom
      if (activeMeta && activeMeta.dynamicObj) {
        const wp = new THREE.Vector3();
        activeMeta.dynamicObj.getWorldPosition(wp);
        const desired = wp.clone().add(new THREE.Vector3(0, 1.4, 3.6));
        camera.position.lerp(desired, 0.08);
        camera.lookAt(wp);
      } else if (camTargetPos) {
        camera.position.lerp(camTargetPos, 0.08);
        camera.lookAt(camLookAt);
      } else {
        const orbitTarget = new THREE.Vector3(
          Math.sin(camYaw + Math.sin(t * 0.15) * 0.25) * 21,
          8.5,
          Math.cos(camYaw + Math.sin(t * 0.15) * 0.25) * 21
        );
        camera.position.lerp(orbitTarget, 0.08);
        camera.lookAt(defaultLook);
      }

      unitree.position.y = Math.sin(t * 1.4) * 0.18;
      armGroup.rotation.x = Math.sin(t * 1.1) * 0.14;
      coreGroup.rotation.y += 0.012;
      icoWire.rotation.x -= 0.008;
      planet.rotation.y += 0.005;
      satGroup.rotation.y += 0.006;

      // Animate 5,000-Fan Wave Terrain
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c - cols / 2) * 0.42;
          const z = (r - rows / 2) * 0.42;
          const wave = Math.sin(x * 0.35 + t * 2.2) * Math.cos(z * 0.35 + t * 1.8) * 0.55;
          dummy.position.set(x, -0.6 + wave, z);
          dummy.rotation.set(wave * 0.6, t * 0.5, wave * 0.4);
          dummy.updateMatrix();
          fanMesh.setMatrixAt(i++, dummy.matrix);
        }
      }
      fanMesh.instanceMatrix.needsUpdate = true;

      if (composer && bloomEnabled) { composer.render(); } else { renderer.render(scene, camera); }
    }
    animate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot3DPBR);
  } else {
    boot3DPBR();
  }
})();
