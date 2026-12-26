(function(){
  if (window.__ASTRA_PQC_RIBBON_V494) return;
  window.__ASTRA_PQC_RIBBON_V494 = true;

  const rib = document.createElement('div');
  rib.id = 'astra-pqc-gd-ribbon';
  rib.style.cssText = 'position:fixed;top:128px;right:10px;z-index:9997;pointer-events:none;background:rgba(3,12,20,0.90);border:1px solid #a29bfe;padding:6px 10px;font-family:monospace;font-size:10px;color:#dff9ff;line-height:1.4;box-shadow:0 0 14px rgba(162,155,254,0.28);';
  document.body.appendChild(rib);

  function ensureMerkleShield(){
    if (!window.scene || !window.THREE || window.__astraMerkleShield) return;
    const THREE = window.THREE;
    const shield = new THREE.Mesh(
      new THREE.DodecahedronGeometry(5.6, 1),
      new THREE.MeshBasicMaterial({ color: 0xa29bfe, wireframe: true, transparent: true, opacity: 0.28 })
    );
    shield.position.set(0, 1.4, -48.0);
    window.scene.add(shield);
    window.__astraMerkleShield = shield;
  }

  async function syncPqcContext(){
    ensureMerkleShield();
    const host = window.location.hostname || 'localhost';
    try {
      const r = await fetch('http://' + host + ':8355/api/pqc/context');
      const c = await r.json();
      rib.innerHTML = '<div style="color:#a29bfe;font-weight:bold;">PQC CONTEXT // ' + (c.drift_status || 'LOCKED') + '</div>'
        + '<div>KEM: <b>' + (c.kem_suite || 'ML-KEM-1024') + '</b> (E:' + (c.kem_epoch_30s || 0) + ')</div>'
        + '<div>MERKLE: <span style="color:#55efc4;">' + (c.merkle_root || '').slice(0, 16) + '...</span></div>'
        + '<div style="color:#ffeaa7;">ADAM LOSS: ' + (c.adam_loss || 0) + ' | PORTS: ' + (c.ports_online || '8/8') + '</div>';
    } catch(e) {}
  }

  function spinShield(){
    if (window.__astraMerkleShield) {
      window.__astraMerkleShield.rotation.y -= 0.004;
      window.__astraMerkleShield.rotation.z += 0.002;
    }
    requestAnimationFrame(spinShield);
  }

  syncPqcContext();
  setInterval(syncPqcContext, 3000);
  requestAnimationFrame(spinShield);
})();
