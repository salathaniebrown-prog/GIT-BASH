(function(){
  if(document.getElementById("v935-spine-hud")) return;
  const old = document.getElementById("v934-spine-hud");
  if(old) old.remove();

  const ports = Array.of(8371,8373,8377,8379,8380,8381,8383,8395,8396,8397,8399,8401,8402,8403,8405);

  const box = document.createElement("div");
  box.id = "v935-spine-hud";
  box.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(5,12,22,0.9);border:1px solid #00f0ff;color:#00f0ff;font:11px/1.45 monospace;padding:10px 12px;border-radius:6px;pointer-events:none;box-shadow:0 0 14px rgba(0,240,255,0.3);min-width:250px;";
  box.innerText = "SPINE MATRIX // INITIALIZING...";
  document.body.appendChild(box);

  let beaconGroup = null;
  let ringMeshes = Array.of();

  function attach3DBeacons(){
    if(!window.THREE || !window.scene || beaconGroup) return;
    if(window.renderer && window.renderer.setPixelRatio){
      window.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }
    beaconGroup = new THREE.Group();
    beaconGroup.name = "v935_merkle_fleet_beacons";

    const colors = Array.of(0x00ff9d, 0x00f0ff, 0xffaa00, 0xb86bff, 0xff3377);
    for(let i = 0; i < 5; i++){
      const geo = new THREE.OctahedronGeometry(0.45, 1);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 0.75,
        metalness: 0.6,
        roughness: 0.2
      });
      const m = new THREE.Mesh(geo, mat);
      m.userData = { angle: (i * Math.PI * 2) / 5, radius: 6.5 + (i * 0.4), speed: 0.012 + (i * 0.002) };
      beaconGroup.add(m);
      ringMeshes.push(m);
    }

    const haloGeo = new THREE.TorusGeometry(6.8, 0.04, 12, 96);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.4 });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    beaconGroup.add(halo);

    window.scene.add(beaconGroup);

    function animateBeacons(){
      requestAnimationFrame(animateBeacons);
      for(let i = 0; i < ringMeshes.length; i++){
        const m = ringMeshes[i];
        m.userData.angle += m.userData.speed;
        m.position.x = Math.cos(m.userData.angle) * m.userData.radius;
        m.position.z = Math.sin(m.userData.angle) * m.userData.radius;
        m.position.y = Math.sin(m.userData.angle * 2) * 0.8;
        m.rotation.y += 0.03;
      }
    }
    animateBeacons();
  }

  async function safeJson(port){
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1800);
    try {
      const r = await fetch("http://localhost:" + port + "/", { signal: ctrl.signal });
      clearTimeout(t);
      return await r.json();
    } catch(e) {
      clearTimeout(t);
      return null;
    }
  }

  async function poll(){
    attach3DBeacons();
    const results = await Promise.all(ports.map(p => safeJson(p)));
    let online = 0;
    let d8405 = null;
    let d8403 = null;
    let d8402 = null;

    for(let i = 0; i < ports.length; i++){
      if(results[i]){
        online++;
        if(ports[i] === 8405) d8405 = results[i];
        if(ports[i] === 8403) d8403 = results[i];
        if(ports[i] === 8402) d8402 = results[i];
      }
    }

    const nodeName = (d8405 && d8405.node) ? d8405.node : "GREENSBORO-DC-ALPHA";
    const merkle = (d8405 && d8405.merkle) ? String(d8405.merkle).slice(0, 12) + "..." : "SYNCING";
    const hashRate = (d8405 && d8405.hash_rate) ? d8405.hash_rate : 0;
    const fs = (d8403 && d8403.fleet_summary) ? d8403.fleet_summary : {};
    const vram = fs.fleet_vram_gb || 2112;
    const pflops = (d8402 && d8402.metrics && d8402.metrics.fp4_pflops) ? d8402.metrics.fp4_pflops : 15.2;

    if(ringMeshes.length > 0 && d8405){
      const pulse = 0.65 + ((hashRate % 100) / 200);
      for(let i = 0; i < ringMeshes.length; i++){
        ringMeshes[i].material.emissiveIntensity = pulse;
      }
    }

    const lines = Array.of(
      "NODE: " + nodeName + " [" + online + "/15 PORTS]",
      "FLEET: " + vram + " GB VRAM | " + pflops + " FP4 PFLOPS",
      "MERKLE: " + merkle + " | HASH: " + hashRate
    );
    box.innerText = lines.join("\n");
    box.style.borderColor = online === 15 ? "#00ff9d" : "#ffaa00";
    box.style.color = online === 15 ? "#00ff9d" : "#ffaa00";
  }

  poll();
  setInterval(poll, 4000);
})();
