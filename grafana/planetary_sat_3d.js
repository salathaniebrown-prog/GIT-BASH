(function(){
  if (window.__astraSat3D) return;
  window.__astraSat3D = true;
  const satMeshes = {}, satTrails = {}, satHist = {}, labels = {};

  function getLabel(id, color){
    if (labels[id]) return labels[id];
    const el = document.createElement('div');
    el.textContent = id;
    el.style.cssText = 'position:fixed;z-index:9990;pointer-events:none;font-family:monospace;font-size:10px;padding:1px 5px;background:rgba(2,10,16,0.78);border:1px solid ' + color + ';color:' + color + ';transform:translate(-50%,-130%);white-space:nowrap;';
    document.body.appendChild(el);
    labels[id] = el;
    return el;
  }

  function projectLabel(mesh, id, color){
    const cam = window.camera || (window.scene && window.scene.children.find(c => c.isCamera));
    if (!mesh || !cam || !window.THREE) return;
    const v = mesh.position.clone().project(cam);
    const el = getLabel(id, color);
    if (v.z > 1) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
  }

  function addOrbitArc(THREE, rx, rz, incRad, color){
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const x = rx * Math.cos(a);
      const z = rz * Math.sin(a);
      const y = z * Math.sin(incRad);
      pts.push(new THREE.Vector3(x, y, z * Math.cos(incRad)));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.45 });
    window.scene.add(new THREE.Line(geo, mat));
  }

  async function syncPlanetary3D(){
    try {
      const r = await fetch('http://localhost:8355/api/assistant/pulse');
      const pulse = await r.json();
      window.ASTRA_ASSISTANT_BRIDGE = pulse;
      const d = pulse.planetary || {};
      if (!window.scene || !window.THREE) return;
      const THREE = window.THREE;

      if (!window.__saturnMesh) {
        const saturn = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 20), new THREE.MeshBasicMaterial({color: 0xf6d365, wireframe: true}));
        saturn.position.set(14.5, 1.8, -4.2);
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.3, 32), new THREE.MeshBasicMaterial({color: 0x00f0ff, side: THREE.DoubleSide, wireframe: true}));
        ring.rotation.x = Math.PI / 2.4;
        saturn.add(ring);
        window.scene.add(saturn);
        window.__saturnMesh = saturn;
        addOrbitArc(THREE, 15.1, 14.8, 0.12, 0xf6d365);

        const pluto = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), new THREE.MeshBasicMaterial({color: 0xa29bfe, wireframe: true}));
        pluto.position.set(-22.0, 4.5, 16.0);
        window.scene.add(pluto);
        window.__plutoMesh = pluto;
        addOrbitArc(THREE, 27.2, 24.5, 0.29, 0xa29bfe);
      }

      (d.satellites || Array.of()).forEach((s, idx) => {
        if (!satMeshes[s.name]) {
          const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({color: 0x55efc4}));
          window.scene.add(m);
          satMeshes[s.name] = m;
          satHist[s.name] = [];
          const tGeo = new THREE.BufferGeometry();
          const tMat = new THREE.LineBasicMaterial({ color: 0x55efc4, transparent: true, opacity: 0.8 });
          const line = new THREE.Line(tGeo, tMat);
          window.scene.add(line);
          satTrails[s.name] = line;
        }
        const latR = (s.lat || 0) * Math.PI / 180;
        const lonR = (s.lon || 0) * Math.PI / 180;
        const rad = 4.2 + idx * 0.65;
        const pos = new THREE.Vector3(
          rad * Math.cos(latR) * Math.cos(lonR),
          rad * Math.sin(latR),
          rad * Math.cos(latR) * Math.sin(lonR)
        );
        satMeshes[s.name].position.copy(pos);
        satHist[s.name].push(pos.clone());
        if (satHist[s.name].length > 36) satHist[s.name].shift();
        satTrails[s.name].geometry.dispose();
        satTrails[s.name].geometry = new THREE.BufferGeometry().setFromPoints(satHist[s.name]);
      });
    } catch(e) {}
  }

  function animLabels(){
    if (window.__saturnMesh) window.__saturnMesh.rotation.y += 0.004;
    if (window.__plutoMesh) window.__plutoMesh.rotation.y += 0.003;
    projectLabel(window.__saturnMesh, 'SATURN-SYS-06 // 9.58AU', '#f6d365');
    projectLabel(window.__plutoMesh, 'PLUTO-KBO-09 // 39.48AU', '#a29bfe');
    Object.keys(satMeshes).forEach(k => projectLabel(satMeshes[k], k, '#55efc4'));
    requestAnimationFrame(animLabels);
  }

  syncPlanetary3D();
  setInterval(syncPlanetary3D, 3000);
  requestAnimationFrame(animLabels);
})();
