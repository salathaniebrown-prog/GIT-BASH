(function(){
  if(document.getElementById("v938-spine-hud")) return;
  const old = document.getElementById("v935-spine-hud") || document.getElementById("v936-spine-hud");
  if(old) old.remove();

  const ports = Array.of(8371,8373,8377,8379,8380,8381,8383,8395,8396,8397,8399,8401,8402,8403,8405);
  const box = document.createElement("div");
  box.id = "v938-spine-hud";
  box.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(5,12,22,0.9);border:1px solid #00f0ff;color:#00f0ff;font:11px/1.45 monospace;padding:10px 12px;border-radius:6px;pointer-events:none;min-width:255px;";
  box.innerText = "SPINE MATRIX // INITIALIZING...";
  document.body.appendChild(box);

  const card = document.createElement("div");
  card.id = "v938-beacon-card";
  card.style.cssText = "display:none;position:fixed;top:14px;right:14px;z-index:10000;background:rgba(6,15,28,0.95);border:1px solid #00ff9d;color:#e0f7ff;font:12px/1.5 monospace;padding:12px 14px;border-radius:8px;min-width:270px;max-width:340px;";
  document.body.appendChild(card);

  let beaconGroup = null, ringMeshes = Array.of(), selectedIdx = -1, speedMult = 1.0;
  let latest8402 = null, latest8403 = null, latest8405 = null;

  const nodes = Array.of(
    { name: "Blackwell 9995WX", vram: 384, port: 8402, role: "15.2 FP4 PFLOPS / 1295W" },
    { name: "VRLA 4x PRO 6000", vram: 384, port: 8403, role: "Multi-GPU Transformer Node" },
    { name: "Yangcom 6x PRO 6000", vram: 576, port: 8403, role: "High-Density Tensor Array" },
    { name: "Microless 4x", vram: 384, port: 8403, role: "Distributed Inference Rig" },
    { name: "NBPC 4x", vram: 384, port: 8403, role: "Parallel Simulation Node" }
  );

  function renderCard(idx){
    if(idx < 0 || idx >= nodes.length){ card.style.display = "none"; return; }
    const b = nodes[idx];
    const spec = (idx === 0 && latest8402 && latest8402.metrics) ? latest8402.metrics.fp4_pflops + " FP4 PFLOPS" : b.role;
    const pwr = (idx === 0 && latest8402 && latest8402.metrics) ? latest8402.metrics.rig_power_w + " W" : "ACTIVE";
    const mk = (latest8405 && latest8405.merkle) ? String(latest8405.merkle).slice(0, 16) + "..." : "VERIFIED";
    card.innerHTML = "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #00ff9d44;padding-bottom:6px;margin-bottom:8px;'><strong style='color:#00ff9d;'>[0" + (idx + 1) + "] " + b.name + "</strong><button id='v938-x' style='background:none;border:1px solid #00f0ff;color:#00f0ff;cursor:pointer;padding:1px 6px;'>X</button></div><div>VRAM: <span style='color:#00f0ff;'>" + b.vram + " GB</span> | PORT: <span style='color:#00f0ff;'>:" + b.port + "</span></div><div>SPEC: <span style='color:#ffaa00;'>" + spec + "</span></div><div>POWER: <span style='color:#00ff9d;'>" + pwr + "</span></div><div>MERKLE: <span style='color:#b86bff;'>" + mk + "</span></div>";
    card.style.display = "block";
    const btn = document.getElementById("v938-x");
    if(btn) btn.onclick = function(){
      selectedIdx = -1;
      for(let i = 0; i < ringMeshes.length; i++) ringMeshes[i].scale.setScalar(1.0);
      card.style.display = "none";
    };
  }
  function setupRaycast(){
    if(!window.THREE || !window.camera || !window.renderer || window.__v938_bound) return;
    window.__v938_bound = true;
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    window.renderer.domElement.addEventListener("pointerdown", function(ev){
      if(!ringMeshes.length) return;
      const r = window.renderer.domElement.getBoundingClientRect();
      const cx = (ev.touches && ev.touches.length) ? ev.touches[0].clientX : ev.clientX;
      const cy = (ev.touches && ev.touches.length) ? ev.touches[0].clientY : ev.clientY;
      ptr.x = ((cx - r.left) / r.width) * 2 - 1;
      ptr.y = -((cy - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(ptr, window.camera);
      const hits = ray.intersectObjects(ringMeshes, false);
      if(hits && hits.length > 0){
        selectedIdx = hits[0].object.userData.nodeIdx;
        for(let i = 0; i < ringMeshes.length; i++) ringMeshes[i].scale.setScalar(i === selectedIdx ? 1.6 : 1.0);
        renderCard(selectedIdx);
      }
    }, false);
  }

  function attach3D(){
    if(!window.THREE || !window.scene) return;
    const prev = window.scene.getObjectByName("v935_merkle_fleet_beacons");
    if(prev) window.scene.remove(prev);
    if(!beaconGroup){
      if(window.renderer && window.renderer.setPixelRatio) window.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      beaconGroup = new THREE.Group();
      beaconGroup.name = "v938_merkle_fleet_beacons";
      const cols = Array.of(0x00ff9d, 0x00f0ff, 0xffaa00, 0xb86bff, 0xff3377);
      for(let i = 0; i < 5; i++){
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.85, metalness: 0.6, roughness: 0.2 }));
        m.userData = { nodeIdx: i, angle: (i * Math.PI * 2) / 5, radius: 6.5 + (i * 0.4), speed: 0.01 + (i * 0.002) };
        beaconGroup.add(m); ringMeshes.push(m);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.045, 12, 96), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 }));
      halo.rotation.x = Math.PI / 2;
      beaconGroup.add(halo);
      window.scene.add(beaconGroup);
      (function anim(){
        requestAnimationFrame(anim);
        for(let i = 0; i < ringMeshes.length; i++){
          const m = ringMeshes[i];
          m.userData.angle += m.userData.speed * speedMult;
          m.position.x = Math.cos(m.userData.angle) * m.userData.radius;
          m.position.z = Math.sin(m.userData.angle) * m.userData.radius;
          m.position.y = Math.sin(m.userData.angle * 2) * 0.8;
          m.rotation.y += 0.03 * speedMult;
        }
        if(selectedIdx >= 0 && ringMeshes[selectedIdx] && window.camera){
          const t = ringMeshes[selectedIdx].position;
          window.camera.position.lerp(new THREE.Vector3(t.x * 1.45, t.y + 3.2, t.z * 1.45), 0.04);
          window.camera.lookAt(t);
        }
      })();
    }
    setupRaycast();
  }

  async function safeJson(p){
    const c = new AbortController(), t = setTimeout(() => c.abort(), 1800);
    try { const r = await fetch("http://localhost:" + p + "/", { signal: c.signal }); clearTimeout(t); return await r.json(); }
    catch(e) { clearTimeout(t); return null; }
  }

  async function poll(){
    attach3D();
    const res = await Promise.all(ports.map(p => safeJson(p)));
    let on = 0;
    for(let i = 0; i < ports.length; i++){
      if(res[i]){ on++; if(ports[i]===8405) latest8405=res[i]; if(ports[i]===8403) latest8403=res[i]; if(ports[i]===8402) latest8402=res[i]; }
    }
    const vram = (latest8403 && latest8403.fleet_summary) ? latest8403.fleet_summary.fleet_vram_gb : 2112;
    const pf = (latest8402 && latest8402.metrics) ? latest8402.metrics.fp4_pflops : 15.2;
    const hr = (latest8405 && latest8405.hash_rate) ? latest8405.hash_rate : 0;
    const mk = (latest8405 && latest8405.merkle) ? String(latest8405.merkle).slice(0, 12) + "..." : "SYNCING";
    speedMult = hr > 0 ? Math.min(2.4, 1.0 + ((hr % 1000) / 1000)) : 1.0;
    if(selectedIdx >= 0) renderCard(selectedIdx);
    box.innerText = Array.of("NODE: GREENSBORO-DC-ALPHA [" + on + "/15]", "FLEET: " + vram + " GB | " + pf + " FP4 PFLOPS", "MERKLE: " + mk + " | TAP BEACON TO LOCK").join("\n");
  }
  poll(); setInterval(poll, 4000);
})();
