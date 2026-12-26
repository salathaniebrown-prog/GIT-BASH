(function () {
  if (window.__V574_LIQUID__) return;
  window.__V574_LIQUID__ = true;

  function addLiquidAndVMs() {
    if (!window.ASTRA_SCENE || !window.THREE) return;
    const s = window.ASTRA_SCENE;
    const old = s.getObjectByName('v574_liquid_group');
    if (old) s.remove(old);

    const g = new THREE.Group();
    g.name = 'v574_liquid_group';
    window.__V573_TARGETS__ = window.__V573_TARGETS__ || Array.of();

    const cMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, metalness: 0.75, roughness: 0.18, emissive: 0x004455 });
    const hMat = new THREE.MeshStandardMaterial({ color: 0xff6d00, metalness: 0.75, roughness: 0.18, emissive: 0x441a00 });
    const cduMat = new THREE.MeshStandardMaterial({ color: 0x10222e, metalness: 0.85, roughness: 0.22 });

    // 1. In-Row Coolant Distribution Units (CDUs) + Vertical Rack Manifold Drops
    Array.of(-2.8, 2.8).forEach((rx, sIdx) => {
      const cdu = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.85, 1.4), cduMat);
      cdu.position.set(rx, 1.42, 6.2);
      cdu.userData = {
        title: 'IN-ROW LIQUID CDU-' + (sIdx + 1) + ' (N+1 REDUNDANT)',
        info: 'Direct-to-Chip Cold Plate Loop | 1,850 L/min | Supply 18.6C / Return 26.8C | Delta-P: 2.8 bar'
      };
      g.add(cdu);
      window.__V573_TARGETS__.push(cdu);

      for (let i = 0; i < 10; i++) {
        if (sIdx === 1 && i >= 1 && i <= 4) continue;
        const z = 4 - i * 2.1;
        const dropC = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 10), cMat);
        dropC.position.set(rx + (sIdx === 0 ? 0.58 : -0.58), 2.9, z - 0.25);

        const dropH = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 10), hMat);
        dropH.position.set(rx + (sIdx === 0 ? 0.58 : -0.58), 2.9, z + 0.25);

        g.add(dropC, dropH);
      }
    });

    // 2. Animated Coolant Flow Pulses + Evaporative Mist Particles
    const pulses = Array.of();
    for (let p = 0; p < 16; p++) {
      const isCold = p % 2 === 0;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshBasicMaterial({ color: isCold ? 0x66ffff : 0xffaa44 })
      );
      orb.position.set(isCold ? -1.1 : 1.1, 4.4, 12 - p * 2.2);
      orb.userData = { dir: isCold ? -1 : 1 };
      g.add(orb);
      pulses.push(orb);
    }

    s.add(g);

    function animateFlow() {
      pulses.forEach(orb => {
        orb.position.z += orb.userData.dir * 0.14;
        if (orb.position.z < -20) orb.position.z = 12;
        if (orb.position.z > 12) orb.position.z = -20;
      });
      requestAnimationFrame(animateFlow);
    }
    animateFlow();
  }

  function injectVmBanner() {
    if (document.getElementById('v574-vm-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'v574-vm-bar';
    bar.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(94vw,680px);background:rgba(4,16,24,0.92);border:1px solid #00ffd5;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:10.5px;color:#ccfff5;z-index:99998;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;';
    bar.textContent = 'SUPERVISOR DLC LIQUID RACKS: 18.6C->26.8C | KVM VFIO-H100 VMs: 32 ACTIVE | vLLM + TRITON + DDP: 1.6Tb/s RoCEv2';
    document.body.appendChild(bar);
  }

  setTimeout(() => {
    addLiquidAndVMs();
    injectVmBanner();
  }, 900);
})();
