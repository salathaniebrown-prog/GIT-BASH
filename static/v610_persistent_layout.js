(function () {
  if (window.__V610_PERSIST__) return;
  window.__V610_PERSIST__ = true;

  let loadedFromDb = false;

  function getScene() {
    if (window.ASTRA_SCENE) return window.ASTRA_SCENE;
    if (window.scene && window.scene.isScene) return window.scene;
    return null;
  }

  function renderSavedMesh(scene, item) {
    const tag = 'v610_node_' + item.id;
    if (scene.getObjectByName(tag)) return;
    let geo = new THREE.BoxGeometry(0.95, 2.5, 1.4);
    if (item.kind === 'cyl') geo = new THREE.CylinderGeometry(0.28, 0.28, 2.6, 14);
    else if (item.kind === 'oct') geo = new THREE.OctahedronGeometry(0.55);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: item.color || 0x00ffd5,
        metalness: 0.75,
        roughness: 0.22,
        emissive: item.color || 0x00ffd5,
        emissiveIntensity: 0.28
      })
    );
    mesh.name = tag;
    mesh.position.set(item.x, item.y, item.z);
    scene.add(mesh);
  }

  function hydrateFromKernel() {
    const scene = getScene();
    if (!scene || !window.THREE || loadedFromDb) return;
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        const nodes = (d && d.design_nodes) || Array.of();
        nodes.forEach(function (n) { renderSavedMesh(scene, n); });
        loadedFromDb = true;
      })
      .catch(function () {});
  }

  document.addEventListener('click', function (e) {
    if (e.target && e.target.tagName === 'BUTTON' && e.target.textContent.trim() === 'APPLY UPGRADE') {
      const inp = e.target.parentElement && e.target.parentElement.querySelector('input');
      const val = inp ? inp.value.trim() : '';
      if (!val) return;
      const low = val.toLowerCase();
      let color = 0x00ffd5;
      let kind = 'box';
      if (low.includes('mi350') || low.includes('amd')) color = 0xff2a3c;
      else if (low.includes('glycol') || low.includes('cool')) { color = 0x00e5ff; kind = 'cyl'; }
      else if (low.includes('solar') || low.includes('diesel') || low.includes('15gw')) color = 0xffaa00;
      else if (low.includes('robot') || low.includes('gmsl') || low.includes('wam')) { color = 0x76ff03; kind = 'oct'; }

      const idx = Math.floor(Math.random() * 12) + 1;
      fetch('http://localhost:8335/api/v610/design_nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spec: val,
          kind: kind,
          color: color,
          x: (idx % 2 === 0 ? -1.9 : 1.9),
          y: 1.25,
          z: 6.5 - ((idx * 1.9) % 18)
        })
      }).catch(function () {});
    }
  }, true);

  function mountClearButton() {
    const panel = document.getElementById('v603-live-upgrader');
    if (!panel || document.getElementById('v610-clear-btn')) return;
    const row = panel.querySelector('div:nth-child(2)');
    if (!row) return;

    const btn = document.createElement('button');
    btn.id = 'v610-clear-btn';
    btn.textContent = 'CLEAR 3D NODES';
    btn.style.cssText = 'background:#3a1118;color:#ff8a96;border:1px solid #ff2a3c;border-radius:4px;padding:4px 8px;font-family:monospace;font-size:10px;cursor:pointer;';
    btn.onclick = function () {
      fetch('http://localhost:8335/api/v610/design_nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clear: true })
      })
        .then(function () {
          const scene = getScene();
          if (scene) {
            scene.children.slice().forEach(function (c) {
              if (c.name && c.name.startsWith('v610_node_')) scene.remove(c);
            });
          }
        })
        .catch(function () {});
    };
    row.appendChild(btn);
  }

  setInterval(hydrateFromKernel, 1500);
  setTimeout(mountClearButton, 1000);
})();
