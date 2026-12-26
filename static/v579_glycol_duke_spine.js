(function () {
  if (window.__V579_GLYCOL_DUKE__) return;
  window.__V579_GLYCOL_DUKE__ = true;

  function buildDryCoolersAndDukeSpine() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v579_glycol_duke');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v579_glycol_duke';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    // 1. Zero-Water Closed-Loop Glycol Side-Wall Finned Dry-Cooler Heat Exchangers
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x183242, metalness: 0.85, roughness: 0.22, emissive: 0x041a24
    });
    const glycolPipeMat = new THREE.MeshStandardMaterial({
      color: 0x00ffc8, metalness: 0.75, roughness: 0.18, emissive: 0x004d3d
    });

    Array.of(-6.1, 6.1).forEach((wx, idx) => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.8, 34), finMat);
      bank.position.set(wx, 2.5, -4);
      bank.userData = {
        title: 'ZERO-WATER DRY-COOLER BANK-' + (idx + 1) + ' (WUE: 0.00)',
        info: '100% Closed-Loop 35% Propylene Glycol | 0 Gallons Water Used | Finned Air-to-Glycol Heat Exchanger | Delta-T: 8.8C'
      };
      g.add(bank);
      window.__V573_TARGETS__.push(bank);

      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 34, 14), glycolPipeMat);
      header.rotation.x = Math.PI / 2;
      header.position.set(wx + (idx === 0 ? 0.28 : -0.28), 4.6, -4);
      header.userData = {
        title: 'CLOSED-LOOP GLYCOL RETURN HEADER-' + (idx + 1),
        info: 'Sealed Glycol Loop | Pressure: 3.6 bar | Zero Evaporation | Direct-to-Chip H100 & RDS Micro-Pod Loop'
      };
      g.add(header);
      window.__V573_TARGETS__.push(header);
    });

    // 2. Duke Energy Dual-Feeder HV Power Spine Busbars (Overhead A & B Feeds)
    const dukeAMat = new THREE.MeshStandardMaterial({ color: 0x00b0ff, metalness: 0.8, roughness: 0.2, emissive: 0x003355 });
    const dukeBMat = new THREE.MeshStandardMaterial({ color: 0x76ff03, metalness: 0.8, roughness: 0.2, emissive: 0x1b4d00 });

    const busA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 36), dukeAMat);
    busA.position.set(-2.2, 4.75, -4);
    busA.userData = {
      title: 'DUKE ENERGY PIEDMONT SPINE // FEEDER-A (230kV -> 13.8kV)',
      info: 'Primary Utility Sub-Station Bus | 99.999% SLA | Auto-Transfer to 20x Diesel (90s) + Rack BBU'
    };

    const busB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 36), dukeBMat);
    busB.position.set(2.2, 4.75, -4);
    busB.userData = {
      title: 'DUKE ENERGY PIEDMONT SPINE // FEEDER-B (REDUNDANT)',
      info: 'Dual-Path Utility Bus + Rooftop Solar Sync | Zero-Interruption Rack BBU + 20x Diesel Backup'
    };

    g.add(busA, busB);
    window.__V573_TARGETS__.push(busA, busB);
    s.add(g);
  }

  function injectTelemetryBanner() {
    const drawer = document.getElementById('v577-drawer');
    if (!drawer || document.getElementById('v579-duke-line')) return;

    const line = document.createElement('div');
    line.id = 'v579-duke-line';
    line.style.cssText = 'color:#76ff03;font-size:10.5px;padding-top:4px;border-top:1px solid rgba(118,255,3,0.25);';
    line.textContent = 'COOLING: ZERO-WATER CLOSED-LOOP GLYCOL (WUE 0.00 | 0 GAL) | POWER: DUKE ENERGY DUAL-FEEDER + SOLAR + 20x DIESEL (90s)';

    const body = drawer.children[1];
    if (body) body.appendChild(line);

    document.querySelectorAll('*').forEach(el => {
      if (el.childNodes.length === 1 && el.textContent.includes('HONEYCOMB H2O')) {
        el.textContent = el.textContent.replace('HONEYCOMB H2O COOLING', 'CLOSED-LOOP GLYCOL (0 H2O)');
      }
    });
  }

  setTimeout(() => {
    buildDryCoolersAndDukeSpine();
    injectTelemetryBanner();
  }, 1200);
})();
