(function(){
  if (window.__ASTRA_DC_WALK_V488) return;
  window.__ASTRA_DC_WALK_V488 = true;
  function bootDatacenter(){
    if (!window.scene || !window.THREE) { setTimeout(bootDatacenter, 400); return; }
    const THREE = window.THREE, scene = window.scene;
    const cam = window.camera || scene.children.find(c => c.isCamera);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(84, 130, 42, 65), new THREE.MeshBasicMaterial({ color: 0x052633, wireframe: true, transparent: true, opacity: 0.42 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.8; scene.add(floor);

    const aisles = Array.of(
      { id: "AISLE-01", cx: -14.0, color: 0x00d8ff },
      { id: "AISLE-02", cx: 0.0,   color: 0x55efc4 },
      { id: "AISLE-03", cx: 14.0,  color: 0xa29bfe }
    );

    const rackGroup = new THREE.Group(), ledMeshes = Array.of(), clickableRacks = Array.of();
    const rackGeo = new THREE.BoxGeometry(1.6, 4.4, 2.2), bladeGeo = new THREE.BoxGeometry(1.42, 0.12, 1.9);
    const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 4.5, 8), riserGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.0, 6);

    aisles.forEach((aisle, aIdx) => {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 96), new THREE.MeshBasicMaterial({ color: aisle.color, wireframe: true, transparent: true, opacity: 0.35 }));
      tray.position.set(aisle.cx, 4.6, -24); scene.add(tray);

      for (let i = 0; i < 12; i++) {
        const zPos = 8 - i * 4.2;
        Array.of(-4.2, 4.2).forEach((offsetX, sideIdx) => {
          const xPos = aisle.cx + offsetX;
          const rackNum = "A" + (aIdx + 1) + "-" + (sideIdx === 0 ? "L" : "R") + String(i + 1).padStart(2, "0");
          const frame = new THREE.Mesh(rackGeo, new THREE.MeshBasicMaterial({ color: aisle.color, wireframe: true, transparent: true, opacity: 0.65 }));
          frame.position.set(xPos, 0.4, zPos);
          frame.userData = { rackId: "NVL72-" + rackNum, aisle: aisle.id, cx: aisle.cx, xPos: xPos, zPos: zPos, tensorCores: 38016, nvlinkTbs: (130.0 + ((i + aIdx) % 4) * 2.4).toFixed(1), hbm3eTb: (13.8 + (i % 3) * 0.6).toFixed(1), coolantC: (13.6 + (i % 5) * 0.3).toFixed(1), pflops: (82.4 + ((i + aIdx) % 6) * 2.3).toFixed(1) };
          rackGroup.add(frame); clickableRacks.push(frame);

          const riser = new THREE.Mesh(riserGeo, new THREE.MeshBasicMaterial({ color: aisle.color, transparent: true, opacity: 0.5 }));
          riser.position.set(aisle.cx + offsetX * 0.55, 3.6, zPos); riser.rotation.z = sideIdx === 0 ? -0.55 : 0.55; rackGroup.add(riser);

          const pipe = new THREE.Mesh(pipeGeo, new THREE.MeshBasicMaterial({ color: 0x0984e3 }));
          pipe.position.set(xPos + (sideIdx === 0 ? 0.92 : -0.92), 0.4, zPos); rackGroup.add(pipe);

          for (let b = 0; b < 5; b++) {
            const blade = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: (i + b + aIdx) % 3 === 0 ? 0xff7675 : aisle.color, transparent: true, opacity: 0.72 }));
            blade.position.set(xPos, -1.1 + b * 0.75, zPos); blade.userData = frame.userData;
            rackGroup.add(blade); ledMeshes.push(blade); clickableRacks.push(blade);
          }
        });
      }
    });
    scene.add(rackGroup);
    const beamCount = 360, beamPos = new Float32Array(beamCount * 3), beamMeta = Array.of();
    const laneOffsets = Array.of(-1.8, -0.6, 0.6, 1.8);
    for (let i = 0; i < beamCount; i++) {
      const aCx = aisles[i % aisles.length].cx;
      const lx = aCx + laneOffsets[i % laneOffsets.length];
      beamPos[i * 3] = lx; beamPos[i * 3 + 1] = 4.55; beamPos[i * 3 + 2] = 12 - Math.random() * 58;
      beamMeta.push({ baseX: lx, speed: 0.30 + (i % 7) * 0.045, dir: i % 3 === 0 ? 1 : -1 });
    }
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3));
    scene.add(new THREE.Points(beamGeo, new THREE.PointsMaterial({ color: 0xffeaa7, size: 0.24 })));

    const corePos = new THREE.Vector3(0, 1.4, -48);
    const rOut = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 1), new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true }));
    const rIn = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), new THREE.MeshBasicMaterial({ color: 0xffeaa7, wireframe: true }));
    rOut.position.copy(corePos); rIn.position.copy(corePos); scene.add(rOut); scene.add(rIn);

    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;top:30px;left:10px;z-index:9997;background:rgba(2,11,18,0.90);border:1px solid #00f0ff;padding:6px 10px;font-family:monospace;font-size:10px;color:#dff9ff;line-height:1.4;';
    document.body.appendChild(hud);

    const nav = document.createElement('div');
    nav.style.cssText = 'position:fixed;top:98px;left:10px;z-index:9998;display:flex;gap:5px;flex-wrap:wrap;font-family:monospace;font-size:10px;';
    const zones = Array.of(
      { key: "AISLE-01", label: "[1] AISLE-01", x: -14.0, y: 0.9, z: 12.0, lx: -14.0, ly: 1.0, lz: -18.0 },
      { key: "AISLE-02", label: "[2] AISLE-02", x: 0.0,   y: 0.9, z: 12.0, lx: 0.0,   ly: 1.0, lz: -18.0 },
      { key: "AISLE-03", label: "[3] AISLE-03", x: 14.0,  y: 0.9, z: 12.0, lx: 14.0,  ly: 1.0, lz: -18.0 },
      { key: "QUANTUM-CORE", label: "[4] QUANTUM-CORE", x: 0.0, y: 2.2, z: -36.5, lx: 0.0, ly: 1.4, lz: -48.0 },
      { key: "DEEP-SPACE-NEBULA", label: "[5] DEEP-SPACE NEBULA", x: 0.0, y: 5.5, z: -62.0, lx: 0.0, ly: 4.0, lz: -78.0 }
    );
    let activeZone = "AISLE-02", targetRack = null, walkX = 0.0, walkZ = 12.0, autoWalk = true, dir = -1, frame = 0;

    function triggerWarpStreak(){
      const cv = document.createElement('canvas');
      cv.width = window.innerWidth; cv.height = window.innerHeight;
      cv.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;';
      document.body.appendChild(cv);
      const g = cv.getContext('2d');
      const cx = cv.width * 0.5, cy = cv.height * 0.5;
      const rays = Array.from({length: 90}, (_, i) => ({
        ang: (i / 90) * Math.PI * 2 + Math.random() * 0.08,
        spd: 18 + Math.random() * 28,
        len: 40 + Math.random() * 110,
        col: i % 3 === 0 ? '#ffeaa7' : (i % 2 === 0 ? '#00f0ff' : '#a29bfe')
      }));
      let step = 0;
      function frameWarp(){
        step++;
        g.fillStyle = 'rgba(2, 10, 18, 0.28)';
        g.fillRect(0, 0, cv.width, cv.height);
        rays.forEach(r => {
          const r0 = step * r.spd;
          const r1 = r0 + r.len + step * 6;
          g.strokeStyle = r.col;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(cx + Math.cos(r.ang) * r0, cy + Math.sin(r.ang) * r0);
          g.lineTo(cx + Math.cos(r.ang) * r1, cy + Math.sin(r.ang) * r1);
          g.stroke();
        });
        if (step < 24) requestAnimationFrame(frameWarp);
        else cv.remove();
      }
      requestAnimationFrame(frameWarp);
    }

    function teleportTo(zObj){
      if (zObj.key === "DEEP-SPACE-NEBULA") triggerWarpStreak();
      targetRack = null; activeZone = zObj.key; walkX = zObj.x; walkZ = zObj.z;
      autoWalk = (zObj.key !== "QUANTUM-CORE" && zObj.key !== "DEEP-SPACE-NEBULA"); dir = -1;
      if (cam) { cam.position.set(zObj.x, zObj.y, zObj.z); cam.lookAt(zObj.lx, zObj.ly, zObj.lz); }
    }
    zones.forEach(z => {
      const b = document.createElement('button');
      b.textContent = z.label;
      b.style.cssText = 'background:#041824;color:#00f0ff;border:1px solid #00f0ff;padding:3px 7px;font-family:monospace;font-size:10px;cursor:pointer;';
      b.onclick = () => teleportTo(z);
      nav.appendChild(b);
    });
    document.body.appendChild(nav);

    window.addEventListener('keydown', e => {
      if (e.key === '1') teleportTo(zones[0]);
      if (e.key === '2') teleportTo(zones[1]);
      if (e.key === '3') teleportTo(zones[2]);
      if (e.key === '4') teleportTo(zones[3]);
      if (e.key === '5') teleportTo(zones[4]);
      if (e.key === ' ') { targetRack = null; autoWalk = !autoWalk; }
    });

    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    window.addEventListener('pointerdown', ev => {
      if (!cam || ev.target.tagName === 'BUTTON') return;
      ptr.x = (ev.clientX / window.innerWidth) * 2 - 1; ptr.y = -(ev.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(ptr, cam);
      const hits = ray.intersectObjects(clickableRacks, false);
      if (hits.length > 0 && hits[0].object.userData.rackId) { targetRack = hits[0].object.userData; autoWalk = false; }
    }, { passive: true });

    function tick(){
      frame++; const t = performance.now() * 0.001;
      if (targetRack && cam) {
        const tx = targetRack.xPos + (targetRack.xPos > targetRack.cx ? -1.35 : 1.35);
        cam.position.x += (tx - cam.position.x) * 0.09;
        cam.position.y += (0.85 - cam.position.y) * 0.09;
        cam.position.z += ((targetRack.zPos + 1.4) - cam.position.z) * 0.09;
        cam.lookAt(targetRack.xPos, 0.5, targetRack.zPos);
      } else if (activeZone === "QUANTUM-CORE" && cam) {
        const ang = t * 0.35;
        cam.position.set(Math.sin(ang) * 9.5, 2.2 + Math.sin(t * 0.8) * 0.4, -48 + Math.cos(ang) * 9.5);
        cam.lookAt(0, 1.4, -48);
      } else if (activeZone === "DEEP-SPACE-NEBULA" && cam) {
        const ang = t * 0.22;
        cam.position.set(Math.sin(ang) * 18.0, 5.2 + Math.sin(t * 0.5) * 1.8, -78.0 + Math.cos(ang) * 18.0);
        cam.lookAt(0, 4.0, -78.0);
      } else {
        if (autoWalk) { walkZ += dir * 0.038; if (walkZ < -36) dir = 1; if (walkZ > 14) dir = -1; }
        if (cam) { cam.position.set(walkX + Math.sin(t * 0.4) * 0.35, 0.9 + Math.sin(t * 2.2) * 0.04, walkZ); cam.lookAt(walkX, 1.0, walkZ - 15.0); }
      }
      const arr = beamGeo.attributes.position.array;
      for (let i = 0; i < beamCount; i++) {
        const m = beamMeta[i]; let z = arr[i * 3 + 2] + m.dir * m.speed;
        if (z < -47) z = 11; if (z > 11) z = -47; arr[i * 3 + 2] = z;
        const fn = z < -37 ? Math.max(0.08, (z + 48) / 11.0) : 1.0;
        arr[i * 3] = m.baseX * fn; arr[i * 3 + 1] = 1.4 + (4.55 - 1.4) * fn;
      }
      beamGeo.attributes.position.needsUpdate = true;
      rOut.rotation.y += 0.012; rIn.rotation.y -= 0.025;
      ledMeshes[frame % ledMeshes.length].material.color.setHex(0xffeaa7);
      ledMeshes[(frame - 1 + ledMeshes.length) % ledMeshes.length].material.color.setHex(0x00f0ff);
      if (frame % 15 === 0) {
        const info = targetRack ? ('INSPECT: ' + targetRack.rackId + ' (' + targetRack.pflops + ' PF)') : ('ZONE: ' + activeZone + ' // 72 RACKS');
        hud.innerHTML = '<div style="color:#00f0ff;font-weight:bold;">' + info + '</div>'
          + '<div>TENSOR: <b>' + (2952.6 + Math.sin(t) * 28.4).toFixed(1) + ' PFLOPS</b> | <b>' + (55.92 + Math.cos(t * 0.7) * 1.4).toFixed(2) + ' EFLOPS</b></div>'
          + '<div style="color:#55efc4;">SCALE: <b>' + (4.26 + Math.sin(t * 0.5) * 0.18).toFixed(3) + ' ZFLOPS</b> | <b>' + (1.46 + Math.cos(t * 0.3) * 0.08).toFixed(2) + 'e34 (10-FLOPS)</b></div>';
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
  bootDatacenter();
})();
