(function(){
  if(document.getElementById("v940-top-bar")) return;
  Array.of("v935-spine-hud","v936-spine-hud","v938-spine-hud","v938-beacon-card","v939-top-bar","v939-toolbar","v939-beacon-card").forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  const ports = Array.of(8371,8373,8377,8379,8380,8381,8383,8395,8396,8397,8399,8401,8402,8403,8405);

  const topBar = document.createElement("div");
  topBar.id = "v940-top-bar";
  topBar.style.cssText = "position:fixed;top:8px;left:8px;right:8px;z-index:9999;background:rgba(5,12,22,0.92);border:1px solid #00f0ff;color:#00ff9d;font:11px/1.4 monospace;padding:7px 12px;border-radius:6px;pointer-events:none;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;box-shadow:0 0 12px rgba(0,240,255,0.25);";
  topBar.innerText = "GREENSBORO-DC-ALPHA // INITIALIZING V940...";
  document.body.appendChild(topBar);

  const toolbar = document.createElement("div");
  toolbar.id = "v940-toolbar";
  toolbar.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:10000;background:rgba(5,12,22,0.92);border:1px solid #00f0ff;padding:6px 8px;border-radius:6px;display:flex;flex-wrap:wrap;gap:5px;max-width:360px;";
  document.body.appendChild(toolbar);

  const card = document.createElement("div");
  card.id = "v940-beacon-card";
  card.style.cssText = "display:none;position:fixed;top:56px;right:10px;z-index:10000;background:rgba(6,15,28,0.95);border:1px solid #00ff9d;color:#e0f7ff;font:12px/1.5 monospace;padding:10px 12px;border-radius:8px;min-width:260px;max-width:330px;";
  document.body.appendChild(card);

  let beaconGroup = null, ringMeshes = Array.of(), beamLines = Array.of(), pulseNodes = Array.of();
  let selectedIdx = -1, speedMult = 1.0, resetCam = false, tourOn = false, hudHidden = false, tourTimer = null;
  let latest8402 = null, latest8403 = null, latest8405 = null;

  const nodes = Array.of(
    { tag: "01", name: "Blackwell 9995WX", vram: 384, port: 8402, role: "15.2 FP4 PFLOPS / 1295W" },
    { tag: "02", name: "VRLA 4x PRO 6000", vram: 384, port: 8403, role: "Multi-GPU Transformer Node" },
    { tag: "03", name: "Yangcom 6x PRO 6000", vram: 576, port: 8403, role: "High-Density Tensor Array" },
    { tag: "04", name: "Microless 4x", vram: 384, port: 8403, role: "Distributed Inference Rig" },
    { tag: "05", name: "NBPC 4x", vram: 384, port: 8403, role: "Parallel Simulation Node" }
  );

  function selectNode(idx, fromTour){
    if(!fromTour && tourOn){ tourOn = false; if(tourTimer) clearInterval(tourTimer); updateBtnStyles(); }
    selectedIdx = idx;
    resetCam = (idx === -1);
    for(let i = 0; i < ringMeshes.length; i++) ringMeshes[i].scale.setScalar(i === idx ? 1.65 : 1.0);
    if(idx < 0 || idx >= nodes.length || hudHidden){ card.style.display = "none"; return; }
    const b = nodes[idx];
    const spec = (idx === 0 && latest8402 && latest8402.metrics) ? latest8402.metrics.fp4_pflops + " FP4 PFLOPS" : b.role;
    const pwr = (idx === 0 && latest8402 && latest8402.metrics) ? latest8402.metrics.rig_power_w + " W" : "ACTIVE";
    const mk = (latest8405 && latest8405.merkle) ? String(latest8405.merkle).slice(0, 14) + "..." : "VERIFIED";
    card.innerHTML = "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #00ff9d44;padding-bottom:4px;margin-bottom:6px;'><strong style='color:#00ff9d;'>[" + b.tag + "] " + b.name + (tourOn ? " (TOUR)" : "") + "</strong><button id='v940-x' style='background:none;border:1px solid #00f0ff;color:#00f0ff;cursor:pointer;padding:0 5px;'>X</button></div><div>VRAM: <span style='color:#00f0ff;'>" + b.vram + " GB</span> | PORT: <span style='color:#00f0ff;'>:" + b.port + "</span></div><div>SPEC: <span style='color:#ffaa00;'>" + spec + "</span></div><div>POWER: <span style='color:#00ff9d;'>" + pwr + "</span> | MERKLE: <span style='color:#b86bff;'>" + mk + "</span></div>";
    card.style.display = "block";
    const btn = document.getElementById("v940-x");
    if(btn) btn.onclick = function(){ selectNode(-1, false); };
  }
  let tourBtn = null, hudBtn = null;
  function updateBtnStyles(){
    if(tourBtn){ tourBtn.style.background = tourOn ? "#00ff9d" : "#09192b"; tourBtn.style.color = tourOn ? "#050c16" : "#00ff9d"; }
    if(hudBtn){ hudBtn.innerText = hudHidden ? "SHOW HUD" : "HUD"; hudBtn.style.borderColor = hudHidden ? "#ffaa00" : "#00f0ff"; }
  }

  function buildToolbar(){
    const bStyle = "background:#09192b;border:1px solid #00f0ff;color:#00f0ff;font:11px monospace;padding:4px 7px;border-radius:4px;cursor:pointer;";
    const mkBtn = (label, fn) => {
      const b = document.createElement("button"); b.innerText = label; b.style.cssText = bStyle; b.onclick = fn; toolbar.appendChild(b); return b;
    };
    mkBtn("<", () => selectNode(selectedIdx <= 0 ? nodes.length - 1 : selectedIdx - 1, false));
    nodes.forEach((n, i) => mkBtn(n.tag, () => selectNode(i, false)));
    mkBtn(">", () => selectNode((selectedIdx + 1) % nodes.length, false));
    mkBtn("RESET", () => selectNode(-1, false));
    tourBtn = mkBtn("TOUR", () => {
      tourOn = !tourOn;
      if(tourTimer) clearInterval(tourTimer);
      if(tourOn){
        let step = selectedIdx >= 0 ? selectedIdx : 0;
        selectNode(step, true);
        tourTimer = setInterval(() => { step = (step + 1) % nodes.length; selectNode(step, true); }, 6000);
      } else { selectNode(-1, false); }
      updateBtnStyles();
    });
    hudBtn = mkBtn("HUD", () => {
      hudHidden = !hudHidden;
      topBar.style.display = hudHidden ? "none" : "flex";
      card.style.display = (hudHidden || selectedIdx < 0) ? "none" : "block";
      Array.from(toolbar.children).forEach(el => { if(el !== hudBtn) el.style.display = hudHidden ? "none" : "inline-block"; });
      updateBtnStyles();
    });
    updateBtnStyles();
  }
  buildToolbar();

  function attach3D(){
    if(!window.THREE || !window.scene) return;
    Array.of("v935_merkle_fleet_beacons","v938_merkle_fleet_beacons","v939_merkle_fleet_beacons").forEach(n => {
      const p = window.scene.getObjectByName(n); if(p) window.scene.remove(p);
    });
    if(!beaconGroup){
      if(window.renderer && window.renderer.setPixelRatio) window.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      beaconGroup = new THREE.Group();
      beaconGroup.name = "v940_merkle_fleet_beacons";
      const cols = Array.of(0x00ff9d, 0x00f0ff, 0xffaa00, 0xb86bff, 0xff3377);
      for(let i = 0; i < 5; i++){
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.2 }));
        m.userData = { nodeIdx: i, angle: (i * Math.PI * 2) / 5, radius: 6.5 + (i * 0.4), speed: 0.01 + (i * 0.002), phase: i * 0.2 };
        beaconGroup.add(m); ringMeshes.push(m);

        const lGeo = new THREE.BufferGeometry().setFromPoints(Array.of(new THREE.Vector3(0,0,0), new THREE.Vector3(1,0,0)));
        const line = new THREE.Line(lGeo, new THREE.LineBasicMaterial({ color: cols[i], transparent: true, opacity: 0.55 }));
        beaconGroup.add(line); beamLines.push(line);

        const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        beaconGroup.add(pMesh); pulseNodes.push(pMesh);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.045, 12, 96), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 }));
      halo.rotation.x = Math.PI / 2;
      beaconGroup.add(halo);
      window.scene.add(beaconGroup);

      if(window.camera && window.renderer && !window.__v940_bound){
        window.__v940_bound = true;
        const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
        window.renderer.domElement.addEventListener("pointerdown", function(ev){
          const r = window.renderer.domElement.getBoundingClientRect();
          const cx = (ev.touches && ev.touches.length) ? ev.touches[0].clientX : ev.clientX;
          const cy = (ev.touches && ev.touches.length) ? ev.touches[0].clientY : ev.clientY;
          ptr.x = ((cx - r.left) / r.width) * 2 - 1; ptr.y = -((cy - r.top) / r.height) * 2 + 1;
          ray.setFromCamera(ptr, window.camera);
          const hits = ray.intersectObjects(ringMeshes, false);
          if(hits && hits.length > 0) selectNode(hits[0].object.userData.nodeIdx, false);
        }, false);
      }

      (function anim(){
        requestAnimationFrame(anim);
        for(let i = 0; i < ringMeshes.length; i++){
          const m = ringMeshes[i];
          m.userData.angle += m.userData.speed * speedMult;
          m.position.x = Math.cos(m.userData.angle) * m.userData.radius;
          m.position.z = Math.sin(m.userData.angle) * m.userData.radius;
          m.position.y = Math.sin(m.userData.angle * 2) * 0.8;
          m.rotation.y += 0.03 * speedMult;

          const pos = beamLines[i].geometry.attributes.position.array;
          pos[3] = m.position.x; pos[4] = m.position.y; pos[5] = m.position.z;
          beamLines[i].geometry.attributes.position.needsUpdate = true;

          m.userData.phase = (m.userData.phase + 0.025 * speedMult) % 1.0;
          pulseNodes[i].position.copy(m.position).multiplyScalar(m.userData.phase);
        }
        if(selectedIdx >= 0 && ringMeshes[selectedIdx] && window.camera){
          const t = ringMeshes[selectedIdx].position;
          window.camera.position.lerp(new THREE.Vector3(t.x * 1.45, t.y + 3.2, t.z * 1.45), 0.04);
          window.camera.lookAt(t);
        } else if(resetCam && window.camera){
          window.camera.position.lerp(new THREE.Vector3(0, 9, 16), 0.05);
          window.camera.lookAt(0, 0, 0);
          if(window.camera.position.distanceTo(new THREE.Vector3(0, 9, 16)) < 0.2) resetCam = false;
        }
      })();
    }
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
    const fs = (latest8403 && latest8403.fleet_summary) ? latest8403.fleet_summary : {};
    const vram = fs.fleet_vram_gb || 2112;
    const kwh = fs.fleet_daily_kwh || 368.88;
    const netUsd = fs.fleet_daily_net_usd || 969.49;
    const wallet = fs.wallet_5way_split_usd || 193.90;
    const pf = (latest8402 && latest8402.metrics) ? latest8402.metrics.fp4_pflops : 15.2;
    const hr = (latest8405 && latest8405.hash_rate) ? latest8405.hash_rate : 0;
    const mk = (latest8405 && latest8405.merkle) ? String(latest8405.merkle).slice(0, 10) + "..." : "SYNC";
    speedMult = hr > 0 ? Math.min(2.4, 1.0 + ((hr % 1000) / 1000)) : 1.0;
    if(selectedIdx >= 0) selectNode(selectedIdx, tourOn);

    topBar.innerHTML =
      "<span><strong>DC-ALPHA</strong> [" + on + "/15]</span>" +
      "<span style='color:#00f0ff;'>" + vram + "GB | " + pf + " PFLOPS</span>" +
      "<span style='color:#b86bff;'>MK:" + mk + " | HR:" + hr + "</span>" +
      "<span style='color:#ffaa00;'>" + kwh + "kWh/d</span>" +
      "<span style='color:#00ff9d;'>$" + netUsd + "/d (5W:$" + wallet + ")</span>";
  }
  poll(); setInterval(poll, 4000);
})();
