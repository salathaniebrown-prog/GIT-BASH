(function () {
  if (window.__V580_VALVE__) return;
  window.__V580_VALVE__ = true;

  let isolated = false;
  let psiBar = 3.60;
  let targetRack = 'RACK R-L4';

  function addValveHighlight() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v580_valve_marker');
    if (old) s.remove(old);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.06, 12, 24),
      new THREE.MeshBasicMaterial({ color: 0x00ffd5 })
    );
    ring.name = 'v580_valve_marker';
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-2.22, 2.9, -2.3);
    s.add(ring);
  }

  function injectValveControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v580-valve-row')) return;

    const row = document.createElement('div');
    row.id = 'v580-valve-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(0,255,213,0.25);';

    const status = document.createElement('span');
    status.style.cssText = 'color:#00ffd5;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'TEST GLYCOL VALVE ISOLATION';
    btn.style.cssText = 'background:#3a2200;color:#ffcf66;border:1px solid #ffaa00;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const marker = window.ASTRA_SCENE && window.ASTRA_SCENE.getObjectByName('v580_valve_marker');
      if (isolated) {
        status.style.color = '#ffcf66';
        status.textContent = 'GLYCOL LOOP: ' + psiBar.toFixed(2) + ' bar | ' + targetRack + ' ISOLATED (118ms) | ROW ONLINE (0 H2O)';
        btn.textContent = 'RESET GLYCOL VALVES';
        if (marker) marker.material.color.setHex(0xff3d00);
      } else {
        status.style.color = '#00ffd5';
        status.textContent = 'GLYCOL LOOP: ' + psiBar.toFixed(2) + ' bar | ALL MANIFOLD VALVES OPEN | WUE: 0.00';
        btn.textContent = 'TEST GLYCOL VALVE ISOLATION';
        if (marker) marker.material.color.setHex(0x00ffd5);
      }
    }

    btn.onclick = function () {
      isolated = !isolated;
      if (isolated) {
        psiBar = 3.18;
        render();
        setTimeout(() => { psiBar = 3.58; render(); }, 600);
      } else {
        psiBar = 3.60;
        render();
      }
    };

    row.appendChild(status);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    addValveHighlight();
    injectValveControls();
  }, 1300);
})();
