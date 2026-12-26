(function () {
  let arcGroup = null;
  let satBeacon = null;
  let beamLine = null;
  let liveEph = null;

  const pollEph = async () => {
    if (document.hidden) return;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch("http://localhost:8321/api/v1115/ephemeris_grid", { signal: ctrl.signal });
      clearTimeout(tid);
      if (res.ok) liveEph = await res.json();
    } catch (e) {}
  };

  const ensureArc = () => {
    if (arcGroup || typeof THREE === "undefined") return;
    const targetScene = window.scene || window.astraScene;
    if (!targetScene) return;

    arcGroup = new THREE.Group();
    arcGroup.name = "v1115_greensboro_kaband_arc";

    const curvePts = Array.of();
    for (let i = 0; i <= 48; i++) {
      const u = (i / 48) * Math.PI;
      curvePts.push(new THREE.Vector3(Math.cos(u) * 9.5, 1.2 + Math.sin(u) * 6.8, -5.5));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(64));
    const arcMat = new THREE.LineBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.45 });
    arcGroup.add(new THREE.Line(arcGeo, arcMat));

    const beaconGeo = new THREE.OctahedronGeometry(0.28, 1);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffd166, wireframe: true });
    satBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    arcGroup.add(satBeacon);

    const beamPts = Array.of(new THREE.Vector3(0, 0, -3.5), new THREE.Vector3(0, 5.0, -5.5));
    const beamGeo = new THREE.BufferGeometry().setFromPoints(beamPts);
    const beamMat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65 });
    beamLine = new THREE.Line(beamGeo, beamMat);
    arcGroup.add(beamLine);

    targetScene.add(arcGroup);
  };

  const animateArc = () => {
    requestAnimationFrame(animateArc);
    if (document.hidden) return;
    ensureArc();
    if (!arcGroup || !satBeacon) return;

    const t = performance.now() * 0.001;
    const elev = (liveEph && liveEph.ka_band_pass) ? liveEph.ka_band_pass.elevation_deg : 45.0;
    const norm = Math.max(0.08, Math.min(0.92, elev / 90.0));
    const u = norm * Math.PI;
    const sx = Math.cos(u) * 9.5;
    const sy = 1.2 + Math.sin(u) * 6.8;
    const sz = -5.5;

    satBeacon.position.set(sx, sy, sz);
    satBeacon.rotation.y = t * 1.8;

    if (beamLine) {
      const pos = beamLine.geometry.attributes.position.array;
      pos[3] = sx;
      pos[4] = sy;
      pos[5] = sz;
      beamLine.geometry.attributes.position.needsUpdate = true;
    }
  };

  pollEph();
  setInterval(pollEph, 4000);
  animateArc();
})();
