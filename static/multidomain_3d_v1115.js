(function () {
  let activeDomain = 'ALL';
  let domainStats = {
    radar: { tracks: 18, sweep_hz: 40 },
    sat: { locked_sats: 22, optical_gbps: 100.0 },
    sub: { active_uuv_links: 6, depth_m: 420 }
  };

  function findScene() {
    if (window.scene && window.THREE) return window.scene;
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && v.isScene) return v;
      } catch (e) {}
    }
    return null;
  }

  function mount3DLayer() {
    const T = window.THREE;
    const scene = findScene();
    if (!T || !scene) {
      setTimeout(mount3DLayer, 1000);
      return;
    }
    const existing = scene.getObjectByName('v1115_multidomain_group');
    if (existing) scene.remove(existing);

    const root = new T.Group();
    root.name = 'v1115_multidomain_group';

    // 1. RADAR SWEEP RING + BEAM
    const radarGroup = new T.Group();
    const ring = new T.Mesh(
      new T.RingGeometry(4.2, 4.35, 64),
      new T.MeshBasicMaterial({ color: 0xffb300, side: T.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.15;
    radarGroup.add(ring);

    const beam = new T.Mesh(
      new T.PlaneGeometry(4.2, 0.14),
      new T.MeshBasicMaterial({ color: 0xffd54f, side: T.DoubleSide, transparent: true, opacity: 0.75 })
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(2.1, 0.18, 0);
    const sweepPivot = new T.Group();
    sweepPivot.add(beam);
    radarGroup.add(sweepPivot);

    // 2. ORBITAL SATELLITES + 3D OPTICAL LASER BEAMS TO DC-ALPHA
    const satGroup = new T.Group();
    const satGeo = new T.OctahedronGeometry(0.22, 0);
    const satMat = new T.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true });
    const laserMat = new T.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.55 });
    const anchorVec = new T.Vector3(0, 0.25, 0);

    const coreBeacon = new T.Mesh(
      new T.SphereGeometry(0.26, 12, 12),
      new T.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.85 })
    );
    coreBeacon.position.copy(anchorVec);
    satGroup.add(coreBeacon);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = Math.cos(a) * 5.6, sy = 5.2 + Math.sin(i) * 0.4, sz = Math.sin(a) * 5.6;
      const m = new T.Mesh(satGeo, satMat);
      m.position.set(sx, sy, sz);
      satGroup.add(m);
      const pts = Array.of(new T.Vector3(sx, sy, sz), anchorVec);
      satGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), laserMat));
    }

    // 3. SUBSEA ACOUSTIC NODES + PULSING SONAR RINGS
    const subGroup = new T.Group();
    const subGeo = new T.SphereGeometry(0.24, 12, 12);
    const subMat = new T.MeshBasicMaterial({ color: 0x00ffaa, wireframe: true });
    const gridHelper = new T.GridHelper(9, 12, 0x00bfa5, 0x004d40);
    gridHelper.position.y = -2.8;
    subGroup.add(gridHelper);

    const sonarMat = new T.MeshBasicMaterial({ color: 0x00ffaa, side: T.DoubleSide, transparent: true, opacity: 0.55 });
    const sonarRings = Array.of();
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2;
      const bx = Math.cos(a) * 3.4, bz = Math.sin(a) * 3.4;
      const node = new T.Mesh(subGeo, subMat);
      node.position.set(bx, -2.5, bz);
      subGroup.add(node);

      const sRing = new T.Mesh(new T.RingGeometry(0.32, 0.4, 32), sonarMat);
      sRing.rotation.x = -Math.PI / 2;
      sRing.position.set(bx, -2.55, bz);
      sRing.userData = { phase: j * 0.9 };
      subGroup.add(sRing);
      sonarRings.push(sRing);
    }

    root.add(radarGroup);
    root.add(satGroup);
    root.add(subGroup);
    scene.add(root);

    let tick = 0;
    function animateLayer() {
      requestAnimationFrame(animateLayer);
      tick += 0.05;
      sweepPivot.rotation.y += Math.max(0.015, (domainStats.radar.sweep_hz || 40) / 1500);
      satGroup.rotation.y -= 0.004;
      subGroup.rotation.y += 0.0025;
      laserMat.opacity = 0.35 + 0.35 * Math.sin(tick);
      sonarRings.forEach(function (sr) {
        const p = (tick * 0.6 + sr.userData.phase) % 2.4;
        const sc = 1 + p * 1.4;
        sr.scale.set(sc, sc, 1);
      });
      sonarMat.opacity = 0.25 + 0.35 * Math.abs(Math.cos(tick * 0.7));
      radarGroup.visible = (activeDomain === 'ALL' || activeDomain === 'RADAR');
      satGroup.visible   = (activeDomain === 'ALL' || activeDomain === 'SATELLITE');
      subGroup.visible   = (activeDomain === 'ALL' || activeDomain === 'SUBSEA');
    }
    animateLayer();
  }

  function mountDomainHUD() {
    const old = document.getElementById('v1115-domain-row');
    if (old) old.remove();
    const dock = document.getElementById('v1102-dc-row')?.parentElement || document.body;
    const row = document.createElement('div');
    row.id = 'v1115-domain-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.35);font-family:monospace;font-size:10px;color:#80deea;';

    const info = document.createElement('span');
    info.textContent = 'v1117 3D LASER+SONAR [ALL]: 100Gbps OPTICAL LOCK | SONAR ACTIVE';

    const btns = document.createElement('span');
    btns.style.cssText = 'display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center;';

    const modes = Array.of('ALL', 'RADAR', 'SATELLITE', 'SUBSEA');
    const btnRefs = {};

    function updateStyles() {
      modes.forEach(function (m) {
        const b = btnRefs[m];
        if (!b) return;
        const on = (activeDomain === m);
        b.style.background = on ? '#004d40' : '#0a1929';
        b.style.color = on ? '#00ffaa' : '#80deea';
        b.style.border = on ? '1px solid #00ffaa' : '1px solid #00838f';
      });
    }

    function renderText() {
      info.textContent = 'v1117 3D [' + activeDomain + '] | RADAR:' + domainStats.radar.tracks + 'trk | LASER-SAT:' + domainStats.sat.locked_sats + ' (' + domainStats.sat.optical_gbps + 'Gbps) | SONAR:' + domainStats.sub.active_uuv_links + 'uuv';
    }

    modes.forEach(function (mode) {
      const b = document.createElement('button');
      b.textContent = mode;
      b.style.cssText = 'border-radius:3px;padding:2px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';
      b.onclick = function () { activeDomain = mode; updateStyles(); renderText(); };
      btnRefs[mode] = b;
      btns.appendChild(b);
    });

    updateStyles();
    row.appendChild(info);
    row.appendChild(btns);
    dock.appendChild(row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) {
          const md = d && d.forensic_merkle_8090 && d.forensic_merkle_8090.multi_domain;
          if (md) {
            domainStats.radar = md.radar_phased_array || domainStats.radar;
            domainStats.sat   = md.orbital_satellites || domainStats.sat;
            domainStats.sub   = md.subsea_acoustic_nodes || domainStats.sub;
            renderText();
          }
        })
        .catch(function () {});
    }, 3000);
  }

  setTimeout(mount3DLayer, 900);
  setTimeout(mountDomainHUD, 1350);
})();
