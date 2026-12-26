(function () {
  if (window.__V581_MI350P__) return;
  window.__V581_MI350P__ = true;

  let slotCount = 4;

  function buildMi350pWorkstation() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v581_mi350p_ws');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v581_mi350p_ws';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x161b22, metalness: 0.85, roughness: 0.22 });
    const amdRedMat = new THREE.MeshStandardMaterial({ color: 0xff2a3c, metalness: 0.7, roughness: 0.2, emissive: 0x550810 });

    const wsChassis = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 1.6), chassisMat);
    wsChassis.position.set(-2.8, 1.1, 6.2);
    wsChassis.userData = {
      title: 'MAIN DATACENTER WORKSTATION // AMD INSTINCT MI350P (CDNA 4)',
      info: 'PCIe 5.0 x16 Dual-Slot Accelerators | 144GB HBM3e + 4 TB/s per card | 8,192 Stream Cores | MXFP4/MXFP6/MXFP8 | ROCm 7'
    };
    g.add(wsChassis);
    window.__V573_TARGETS__.push(wsChassis);

    for (let c = 0; c < 8; c++) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 1.25), amdRedMat);
      card.position.set(-2.8, 0.45 + c * 0.21, 6.2);
      card.name = 'mi350p_slot_' + c;
      g.add(card);
    }

    s.add(g);
  }

  function injectMi350pControls() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v581-amd-row')) return;

    const row = document.createElement('div');
    row.id = 'v581-amd-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,42,60,0.35);';

    const status = document.createElement('span');
    status.style.cssText = 'color:#ff7b89;font-size:10.5px;';

    const btn = document.createElement('button');
    btn.textContent = 'CYCLE MI350P SLOTS (2/4/8)';
    btn.style.cssText = 'background:#330b12;color:#ff8a96;border:1px solid #ff2a3c;border-radius:3px;padding:3px 8px;font-family:monospace;font-size:10px;cursor:pointer;';

    function render() {
      const hbmGb = slotCount * 144;
      const bwTbs = slotCount * 4;
      const pflops = (slotCount * 4.6).toFixed(1);
      status.textContent = 'MI350P CDNA4 (PCIe 5.0): ' + slotCount + 'x CARDS | ' + hbmGb + 'GB HBM3e | ' + bwTbs + ' TB/s BW | ' + pflops + ' PF MXFP4';

      if (window.ASTRA_SCENE) {
        for (let c = 0; c < 8; c++) {
          const m = window.ASTRA_SCENE.getObjectByName('mi350p_slot_' + c);
          if (m) m.visible = c < slotCount;
        }
      }
    }

    btn.onclick = function () {
      slotCount = slotCount === 2 ? 4 : (slotCount === 4 ? 8 : 2);
      render();
    };

    row.appendChild(status);
    row.appendChild(btn);
    const body = drawer.children[1];
    if (body) body.appendChild(row);
    render();
  }

  setTimeout(() => {
    buildMi350pWorkstation();
    injectMi350pControls();
  }, 1400);
})();
