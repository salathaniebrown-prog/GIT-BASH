(function(){
  if(document.getElementById("v945-top")) return;
  Array.of("v935-spine-hud","v936-spine-hud","v938-spine-hud","v939-top-bar","v940-top-bar","v940-toolbar","v940-beacon-card","v942-top-bar","v942-toolbar","v942-beacon-card","v944-top","v944-wf","v944-bar","v944-card").forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  const topBar = document.createElement("div");
  topBar.id = "v945-top";
  topBar.style.cssText = "position:fixed;top:6px;left:6px;right:6px;z-index:9999;background:rgba(4,10,20,0.92);border:1px solid #00f0ff;color:#00ff9d;font:11px/1.35 monospace;padding:6px 10px;border-radius:6px;pointer-events:none;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;";
  topBar.innerText = "DC-ALPHA // BOOTING 32 CLICKABLE RACKS + ORBITAL MESH...";
  document.body.appendChild(topBar);

  const wfPanel = document.createElement("div");
  wfPanel.id = "v945-wf";
  wfPanel.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(4,10,20,0.92);border:1px solid #b86bff;color:#e0f7ff;font:10px/1.4 monospace;padding:7px 9px;border-radius:6px;pointer-events:none;min-width:215px;";
  wfPanel.innerText = "3-WORKFLOW MESH TEST // PROBING...";
  document.body.appendChild(wfPanel);

  const toolbar = document.createElement("div");
  toolbar.id = "v945-bar";
  toolbar.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:10000;background:rgba(4,10,20,0.92);border:1px solid #00f0ff;padding:5px 7px;border-radius:6px;display:flex;flex-wrap:wrap;gap:4px;max-width:330px;";
  document.body.appendChild(toolbar);

  const card = document.createElement("div");
  card.id = "v945-card";
  card.style.cssText = "display:none;position:fixed;top:48px;right:10px;z-index:10000;background:rgba(5,14,26,0.95);border:1px solid #00ff9d;color:#e0f7ff;font:11px/1.45 monospace;padding:9px 11px;border-radius:6px;min-width:250px;max-width:310px;";
  document.body.appendChild(card);

  window.__v945 = { mode: "OVERVIEW", selType: "", selIdx: -1, tour: false, hud: true, speed: 1.0, beacons: Array.of(), racks: Array.of(), beams: Array.of(), d8401: null, d8403: null, d8405: null };
  const S = window.__v945;

  const nodes = Array.of(
    { tag: "01", name: "Blackwell 9995WX", port: 8402, info: "Host /proc CPU & FP4 Master" },
    { tag: "02", name: "VRLA 4x PRO 6000", port: 8403, info: "Live Host RAM & Compute Pool" },
    { tag: "03", name: "Yangcom 6x PRO 6000", port: 8403, info: "Storage & SQLite WAL Engine" },
    { tag: "04", name: "Microless 4x", port: 8405, info: "Repo SHA-256 Merkle Verifier" },
    { tag: "05", name: "NBPC 4x", port: 8401, info: "Hybrid PC Worker Offload Bridge" }
  );

  const wfRoles = Array.of("GIT-BASH SPINE (:8321/:8405)", "ASTRA ENTERPRISE (:8403)", "ALSTRA COMMAND (:8401/:8395)", "SQLITE WAL LEDGER (:8395)");

  window.__v945_inspect = function(kind, idx){
    S.selType = kind; S.selIdx = idx;
    S.beacons.forEach((m, i) => m.scale.setScalar(kind === "BEACON" && i === idx ? 1.65 : 1.0));
    S.racks.forEach((r, i) => {
      const active = (kind === "RACK" && i === idx);
      r.scale.set(active ? 1.18 : 1.0, active ? 1.08 : 1.0, active ? 1.18 : 1.0);
      r.material.emissive.setHex(active ? 0x003344 : 0x000000);
    });
    if(!kind || idx < 0 || !S.hud){ card.style.display = "none"; S.mode = "OVERVIEW"; return; }

    if(kind === "BEACON"){
      S.mode = "BEACON";
      const n = nodes[idx];
      let live = n.info;
      if(idx === 0 && S.d8403) live = "CPU LOAD: " + S.d8403.cpu_pct + "%";
      if(idx === 1 && S.d8403) live = "RAM: " + S.d8403.ram_used + " / " + S.d8403.ram_tot + " GB";
      if(idx === 2 && S.d8403) live = "DISK FREE: " + S.d8403.disk_free + " GB";
      if(idx === 3 && S.d8405) live = "MERKLE: " + String(S.d8405.merkle).slice(0, 14) + "...";
      if(idx === 4 && S.d8401) live = "BRIDGE: " + S.d8401.mode;
      card.innerHTML = "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #00ff9d44;padding-bottom:3px;margin-bottom:5px;'><strong style='color:#00ff9d;'>[ORBIT " + n.tag + "] " + n.name + "</strong><button onclick='window.__v945_inspect(\"\",-1)' style='background:none;border:1px solid #00f0ff;color:#00f0ff;cursor:pointer;padding:0 4px;'>X</button></div><div>PORT: :" + n.port + " | <span style='color:#ffaa00;'>" + live + "</span></div>";
    } else if(kind === "RACK"){
      S.mode = "RACK";
      const rNum = String(idx + 1).padStart(2, "0");
      const aisle = "AISLE-0" + (Math.floor(idx / 8) + 1);
      const wf = wfRoles[idx % wfRoles.length];
      const baseCpu = S.d8403 ? S.d8403.cpu_pct : 12.0;
      const tempC = (21.5 + (baseCpu * 0.14) + ((idx % 7) * 0.4)).toFixed(1);
      const kw = (14.2 + ((idx % 5) * 1.1) + (baseCpu * 0.05)).toFixed(1);
      card.innerHTML = "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #00f0ff44;padding-bottom:3px;margin-bottom:5px;'><strong style='color:#00f0ff;'>[RACK-" + rNum + "] " + aisle + "</strong><button onclick='window.__v945_inspect(\"\",-1)' style='background:none;border:1px solid #00f0ff;color:#00f0ff;cursor:pointer;padding:0 4px;'>X</button></div><div>WORKLOAD: <span style='color:#00ff9d;'>" + wf + "</span></div><div>THERMAL: <span style='color:#ffaa00;'>" + tempC + " °C</span> | DRAW: <span style='color:#00f0ff;'>" + kw + " kW</span></div>";
    }
    card.style.display = "block";
  };
  function buildScene(){
    if(!window.THREE || !window.scene || window.scene.getObjectByName("v945_full_world")) return;
    Array.of("v935_merkle_fleet_beacons","v938_merkle_fleet_beacons","v939_merkle_fleet_beacons","v940_merkle_fleet_beacons","v942_live_beacons","v944_full_world").forEach(n => {
      const o = window.scene.getObjectByName(n); if(o) window.scene.remove(o);
    });
    if(window.renderer && window.renderer.setPixelRatio) window.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const root = new THREE.Group();
    root.name = "v945_full_world";
    root.add(new THREE.GridHelper(34, 34, 0x00f0ff, 0x0a253a));

    // 32 Clickable Floor Racks (y = 0..2.3, x = +-4.5, +-9.0)
    const rackGeo = new THREE.BoxGeometry(1.15, 2.3, 1.45);
    const ledGeo = new THREE.BoxGeometry(0.88, 0.08, 1.48);
    const rowsX = Array.of(-9.0, -4.5, 4.5, 9.0);
    let rIdx = 0;
    for(let r = 0; r < rowsX.length; r++){
      for(let c = 0; c < 8; c++){
        const z = -12.25 + (c * 3.5);
        const rack = new THREE.Mesh(rackGeo, new THREE.MeshStandardMaterial({ color: 0x0d1b2a, metalness: 0.7, roughness: 0.3 }));
        rack.position.set(rowsX[r], 1.15, z);
        rack.userData = { kind: "RACK", idx: rIdx };
        root.add(rack); S.racks.push(rack);

        const led = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: (r + c) % 2 === 0 ? 0x00ff9d : 0x00f0ff }));
        led.position.set(rowsX[r], 1.85, z);
        root.add(led);
        rIdx++;
      }
    }

    // Deep-Space Starfield Dome
    const stars = new Float32Array(900);
    for(let i = 0; i < 900; i += 3){
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rad = 60 + Math.random() * 25;
      stars[i] = rad * Math.sin(ph) * Math.cos(th);
      stars[i+1] = Math.abs(rad * Math.cos(ph)) + 4;
      stars[i+2] = rad * Math.sin(ph) * Math.sin(th);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    root.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 })));

    // High-Orbit Space Beacons & Laser Lattice (y = +9.5, radius = 15..18)
    const cols = Array.of(0x00ff9d, 0x00f0ff, 0xffaa00, 0xb86bff, 0xff3377);
    const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.8 }));
    hub.position.set(0, 9.5, 0); root.add(hub);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(16.5, 0.06, 12, 96), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 9.5; root.add(halo);

    for(let i = 0; i < 5; i++){
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.9 }));
      m.userData = { kind: "BEACON", idx: i, ang: (i * Math.PI * 2) / 5, rad: 15.0 + (i * 0.7), spd: 0.008 + (i * 0.0015) };
      root.add(m); S.beacons.push(m);

      const lg = new THREE.BufferGeometry().setFromPoints(Array.of(new THREE.Vector3(0, 9.5, 0), new THREE.Vector3(0, 9.5, 0)));
      const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: cols[i], transparent: true, opacity: 0.6 }));
      root.add(ln); S.beams.push(ln);
    }

    window.scene.add(root);

    if(window.camera && window.renderer && !window.__v945_ray){
      window.__v945_ray = true;
      const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
      window.renderer.domElement.addEventListener("pointerdown", function(ev){
        const rect = window.renderer.domElement.getBoundingClientRect();
        const cx = (ev.touches && ev.touches.length) ? ev.touches[0].clientX : ev.clientX;
        const cy = (ev.touches && ev.touches.length) ? ev.touches[0].clientY : ev.clientY;
        ptr.x = ((cx - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((cy - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(ptr, window.camera);
        const targets = S.beacons.concat(S.racks);
        const hits = ray.intersectObjects(targets, false);
        if(hits && hits.length > 0){
          const ud = hits[0].object.userData;
          window.__v945_inspect(ud.kind, ud.idx);
        }
      }, false);
    }

    (function loop(){
      requestAnimationFrame(loop);
      hub.rotation.y += 0.01;
      for(let i = 0; i < S.beacons.length; i++){
        const m = S.beacons[i]; m.userData.ang += m.userData.spd * S.speed;
        m.position.set(Math.cos(m.userData.ang) * m.userData.rad, 9.5 + Math.sin(m.userData.ang * 2) * 1.1, Math.sin(m.userData.ang) * m.userData.rad);
        m.rotation.y += 0.03;
        const arr = S.beams[i].geometry.attributes.position.array;
        arr[3] = m.position.x; arr[4] = m.position.y; arr[5] = m.position.z;
        S.beams[i].geometry.attributes.position.needsUpdate = true;
      }
      if(!window.camera) return;
      if(S.mode === "BEACON" && S.selIdx >= 0 && S.beacons[S.selIdx]){
        const t = S.beacons[S.selIdx].position;
        window.camera.position.lerp(new THREE.Vector3(t.x * 1.32, t.y + 3.0, t.z * 1.32), 0.045);
        window.camera.lookAt(t);
      } else if(S.mode === "RACK" && S.selIdx >= 0 && S.racks[S.selIdx]){
        const t = S.racks[S.selIdx].position;
        window.camera.position.lerp(new THREE.Vector3(t.x * 0.55, t.y + 2.4, t.z + 4.2), 0.05);
        window.camera.lookAt(t);
      } else if(S.mode === "FLOOR"){
        window.camera.position.lerp(new THREE.Vector3(0, 4.2, 16.5), 0.05);
        window.camera.lookAt(0, 1.2, 0);
      } else if(S.mode === "SPACE"){
        window.camera.position.lerp(new THREE.Vector3(0, 24.0, 26.0), 0.05);
        window.camera.lookAt(0, 9.5, 0);
      } else if(S.mode === "OVERVIEW"){
        window.camera.position.lerp(new THREE.Vector3(0, 13.0, 27.0), 0.04);
        window.camera.lookAt(0, 5.0, 0);
      }
    })();
  }
  let tourTmr = null;
  const bCss = "background:#09192b;border:1px solid #00f0ff;color:#00f0ff;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
  const addB = (txt, fn) => { const b = document.createElement("button"); b.innerText = txt; b.style.cssText = bCss; b.onclick = fn; toolbar.appendChild(b); return b; };

  addB("FLOOR", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v945_inspect("", -1); S.mode = "FLOOR"; });
  addB("SPACE", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v945_inspect("", -1); S.mode = "SPACE"; });
  addB("ALL", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v945_inspect("", -1); S.mode = "OVERVIEW"; });
  nodes.forEach((n, i) => addB(n.tag, () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v945_inspect("BEACON", i); }));
  addB("RACK-01", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v945_inspect("RACK", 0); });
  addB("TOUR", () => {
    S.tour = !S.tour; if(tourTmr) clearInterval(tourTmr);
    if(S.tour){ let k = 0; window.__v945_inspect("BEACON", 0); tourTmr = setInterval(() => { k = (k + 1) % 5; window.__v945_inspect("BEACON", k); }, 5500); }
    else { window.__v945_inspect("", -1); }
  });
  addB("TEST 3WF", () => runDeploymentTest());
  const hudB = addB("HUD", () => {
    S.hud = !S.hud;
    topBar.style.display = S.hud ? "flex" : "none";
    wfPanel.style.display = S.hud ? "block" : "none";
    card.style.display = (S.hud && S.selIdx >= 0) ? "block" : "none";
    Array.from(toolbar.children).forEach(el => { if(el !== hudB) el.style.display = S.hud ? "inline-block" : "none"; });
    hudB.innerText = S.hud ? "HUD" : "SHOW";
  });

  async function probe(url){
    const t0 = performance.now(), c = new AbortController(), tm = setTimeout(() => c.abort(), 1800);
    try {
      const r = await fetch(url, { signal: c.signal }); clearTimeout(tm);
      const ms = Math.round(performance.now() - t0);
      return { ok: r.ok, ms: ms, data: r.headers.get("content-type")?.includes("json") ? await r.json() : null };
    } catch(e) { clearTimeout(tm); return { ok: false, ms: 0, data: null }; }
  }

  async function runDeploymentTest(){
    buildScene();
    const [p8321, p8401, p8403, p8405, p8395] = await Promise.all([
      probe("http://localhost:8321/v945_dc_space_full.js"),
      probe("http://localhost:8401/"),
      probe("http://localhost:8403/"),
      probe("http://localhost:8405/"),
      probe("http://localhost:8395/")
    ]);
    if(p8401.data) S.d8401 = p8401.data;
    if(p8403.data) S.d8403 = p8403.data;
    if(p8405.data) S.d8405 = p8405.data;

    const wf1 = p8321.ok && p8405.ok;
    const wf2 = p8403.ok;
    const wf3 = p8401.ok && p8395.ok;
    const passCnt = (wf1 ? 1 : 0) + (wf2 ? 1 : 0) + (wf3 ? 1 : 0);

    const cpu = S.d8403 ? S.d8403.cpu_pct : 0;
    const ram = S.d8403 ? (S.d8403.ram_used + "/" + S.d8403.ram_tot + "GB") : "--";
    const disk = S.d8403 ? (S.d8403.disk_free + "GB") : "--";
    const mk = S.d8405 ? String(S.d8405.merkle).slice(0, 10) + "..." : "--";
    S.speed = 1.0 + (cpu / 100);
    if(S.selIdx >= 0) window.__v945_inspect(S.selType, S.selIdx);

    topBar.innerHTML =
      "<span><strong>DC-ALPHA</strong> [32 RACKS + ORBIT]</span>" +
      "<span style='color:#00ff9d;'>CPU:" + cpu + "%</span>" +
      "<span style='color:#00f0ff;'>RAM:" + ram + "</span>" +
      "<span style='color:#ffaa00;'>FREE:" + disk + "</span>" +
      "<span style='color:#b86bff;'>MK:" + mk + "</span>";

    wfPanel.innerHTML =
      "<div style='color:#00ff9d;border-bottom:1px solid #b86bff55;margin-bottom:3px;'><strong>MESH 3D DEPLOYMENT [" + passCnt + "/3 WF]</strong></div>" +
      "<div>1. GIT-BASH (:8321/:8405): <span style='color:" + (wf1?"#00ff9d":"#ff4466") + ";'>" + (wf1 ? "PASS " + p8321.ms + "ms" : "FAIL") + "</span></div>" +
      "<div>2. ASTRA CORE (:8403): <span style='color:" + (wf2?"#00ff9d":"#ff4466") + ";'>" + (wf2 ? "PASS " + p8403.ms + "ms" : "FAIL") + "</span></div>" +
      "<div>3. ALSTRA CMD (:8401/:8395): <span style='color:" + (wf3?"#00ff9d":"#ff4466") + ";'>" + (wf3 ? "PASS " + p8401.ms + "ms" : "FAIL") + "</span></div>";
  }

  runDeploymentTest();
  setInterval(runDeploymentTest, 5000);
})();

window.addEventListener("keydown", function(e){
  const S = window.__v945;
  if(!S || !window.__v945_inspect) return;
  if(e.key === "ArrowRight"){
    const next = S.selType === "RACK" ? (S.selIdx + 1) % 32 : 0;
    window.__v945_inspect("RACK", next);
  } else if(e.key === "ArrowLeft"){
    const prev = S.selType === "RACK" ? (S.selIdx + 31) % 32 : 31;
    window.__v945_inspect("RACK", prev);
  } else if(e.key === "Escape"){
    window.__v945_inspect("", -1);
  }
});

(function(){
  if(document.getElementById("v947-modal")) return;
  const bar = document.getElementById("v945-bar");
  const top = document.getElementById("v945-top");

  const modal = document.createElement("div");
  modal.id = "v947-modal";
  modal.style.cssText = "display:none;position:fixed;inset:44px 12px 52px 12px;z-index:10001;background:rgba(4,11,22,0.97);border:1px solid #00ff9d;border-radius:8px;padding:12px;color:#e0f7ff;font:11px/1.45 monospace;overflow:auto;box-shadow:0 0 24px rgba(0,255,157,0.3);";
  modal.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #00ff9d55;padding-bottom:6px;margin-bottom:8px;'><strong style='color:#00ff9d;'>ASTRA MESH AUDIT & README VIEWER</strong><div><button id='v947-tab-json' style='background:#09192b;border:1px solid #00f0ff;color:#00f0ff;padding:2px 7px;margin-right:4px;cursor:pointer;'>AUDIT JSON</button><button id='v947-tab-md' style='background:#09192b;border:1px solid #b86bff;color:#b86bff;padding:2px 7px;margin-right:8px;cursor:pointer;'>README.MD</button><button id='v947-close' style='background:none;border:1px solid #ff4466;color:#ff4466;padding:2px 7px;cursor:pointer;'>X</button></div></div><pre id='v947-body' style='white-space:pre-wrap;margin:0;color:#bff5ff;'>Loading...</pre>";
  document.body.appendChild(modal);

  let cacheJson = "Loading audit...", cacheMd = "Loading README...";
  async function loadDocs(){
    try { const r1 = await fetch("/reports/v945_mesh_audit.json"); if(r1.ok) cacheJson = await r1.text(); } catch(e){}
    try { const r2 = await fetch("/README.md"); if(r2.ok) cacheMd = await r2.text(); } catch(e){}
    document.getElementById("v947-body").textContent = cacheJson;
  }

  document.getElementById("v947-tab-json").onclick = () => { document.getElementById("v947-body").textContent = cacheJson; };
  document.getElementById("v947-tab-md").onclick = () => { document.getElementById("v947-body").textContent = cacheMd; };
  document.getElementById("v947-close").onclick = () => { modal.style.display = "none"; };

  if(bar){
    const btn = document.createElement("button");
    btn.innerText = "AUDIT";
    btn.style.cssText = "background:#09192b;border:1px solid #00ff9d;color:#00ff9d;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
    btn.onclick = () => {
      const open = modal.style.display === "block";
      modal.style.display = open ? "none" : "block";
      if(!open) loadDocs();
    };
    bar.appendChild(btn);
  }

  let ticker = document.getElementById("v947-ticker");
  if(!ticker && top){
    ticker = document.createElement("span");
    ticker.id = "v947-ticker";
    ticker.style.cssText = "color:#00ff9d;font-weight:bold;";
    ticker.innerText = "BLK:-- | ASTRA:--";
    top.appendChild(ticker);
  }

  async function pollSettlement(){
    try {
      const r = await fetch("http://localhost:8396/");
      const d = await r.json();
      if(ticker) ticker.innerText = "BLK:#" + (d.block_height || 1000) + " (" + (d.confirmed_txs || 0) + " TX) | " + (d.astra_credits || 0) + " ASTRA";
    } catch(e){}
  }
  pollSettlement();
  setInterval(pollSettlement, 5000);
})();

(function(){
  if(window.__v948_active) return;
  window.__v948_active = true;

  const bar = document.getElementById("v945-bar");
  const modal = document.getElementById("v947-modal");
  const body = document.getElementById("v947-body");
  window.__v948_site = "DC-ALPHA";

  // 1. Add [LEDGER] tab inside existing [AUDIT] modal
  if(modal && body){
    const headerBtns = modal.querySelector("div > div");
    if(headerBtns && !document.getElementById("v948-tab-ledger")){
      const lBtn = document.createElement("button");
      lBtn.id = "v948-tab-ledger";
      lBtn.innerText = "LEDGER :8395";
      lBtn.style.cssText = "background:#09192b;border:1px solid #ffaa00;color:#ffaa00;padding:2px 7px;margin-right:8px;cursor:pointer;";
      lBtn.onclick = async () => {
        body.textContent = "Fetching live SQLite WAL snapshots from :8395...";
        try {
          const r = await fetch("http://localhost:8395/");
          const d = await r.json();
          body.textContent = JSON.stringify(d, null, 2);
        } catch(e) {
          body.textContent = "Error reading :8395 WAL ledger: " + e;
        }
      };
      headerBtns.insertBefore(lBtn, headerBtns.lastElementChild);
    }
  }

  // 2. Add [DC-ALPHA / DC-BETA] 32-Rack Floor Switcher
  if(bar && !document.getElementById("v948-site-btn")){
    const sBtn = document.createElement("button");
    sBtn.id = "v948-site-btn";
    sBtn.innerText = "SITE: DC-ALPHA";
    sBtn.style.cssText = "background:#09192b;border:1px solid #b86bff;color:#b86bff;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
    sBtn.onclick = () => {
      const isBeta = window.__v948_site === "DC-ALPHA";
      window.__v948_site = isBeta ? "DC-BETA" : "DC-ALPHA";
      sBtn.innerText = "SITE: " + window.__v948_site;
      sBtn.style.borderColor = isBeta ? "#ffaa00" : "#b86bff";
      sBtn.style.color = isBeta ? "#ffaa00" : "#b86bff";

      const S = window.__v945;
      if(S && S.racks){
        S.racks.forEach((rk, i) => {
          rk.material.color.setHex(isBeta ? 0x1e1035 : 0x0d1b2a);
          rk.userData.site = window.__v948_site;
          rk.userData.globalRack = isBeta ? (i + 33) : (i + 1);
        });
      }
      const top = document.getElementById("v945-top");
      if(top && top.firstElementChild){
        top.firstElementChild.innerHTML = "<strong>" + window.__v948_site + "</strong> [" + (isBeta ? "PIEDMONT-EAST RACKS 33-64" : "GREENSBORO-WEST RACKS 01-32") + "]";
      }
    };
    bar.appendChild(sBtn);
  }
})();

(function(){
  if(window.__v948_active) return;
  window.__v948_active = true;

  const bar = document.getElementById("v945-bar");
  const modal = document.getElementById("v947-modal");
  const body = document.getElementById("v947-body");
  window.__v948_site = "DC-ALPHA";

  // 1. Add [LEDGER] tab inside existing [AUDIT] modal
  if(modal && body){
    const headerBtns = modal.querySelector("div > div");
    if(headerBtns && !document.getElementById("v948-tab-ledger")){
      const lBtn = document.createElement("button");
      lBtn.id = "v948-tab-ledger";
      lBtn.innerText = "LEDGER :8395";
      lBtn.style.cssText = "background:#09192b;border:1px solid #ffaa00;color:#ffaa00;padding:2px 7px;margin-right:8px;cursor:pointer;";
      lBtn.onclick = async () => {
        body.textContent = "Fetching live SQLite WAL snapshots from :8395...";
        try {
          const r = await fetch("http://localhost:8395/");
          const d = await r.json();
          body.textContent = JSON.stringify(d, null, 2);
        } catch(e) {
          body.textContent = "Error reading :8395 WAL ledger: " + e;
        }
      };
      headerBtns.insertBefore(lBtn, headerBtns.lastElementChild);
    }
  }

  // 2. Add [DC-ALPHA / DC-BETA] 32-Rack Floor Switcher
  if(bar && !document.getElementById("v948-site-btn")){
    const sBtn = document.createElement("button");
    sBtn.id = "v948-site-btn";
    sBtn.innerText = "SITE: DC-ALPHA";
    sBtn.style.cssText = "background:#09192b;border:1px solid #b86bff;color:#b86bff;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
    sBtn.onclick = () => {
      const isBeta = window.__v948_site === "DC-ALPHA";
      window.__v948_site = isBeta ? "DC-BETA" : "DC-ALPHA";
      sBtn.innerText = "SITE: " + window.__v948_site;
      sBtn.style.borderColor = isBeta ? "#ffaa00" : "#b86bff";
      sBtn.style.color = isBeta ? "#ffaa00" : "#b86bff";

      const S = window.__v945;
      if(S && S.racks){
        S.racks.forEach((rk, i) => {
          rk.material.color.setHex(isBeta ? 0x1e1035 : 0x0d1b2a);
          rk.userData.site = window.__v948_site;
          rk.userData.globalRack = isBeta ? (i + 33) : (i + 1);
        });
      }
      const top = document.getElementById("v945-top");
      if(top && top.firstElementChild){
        top.firstElementChild.innerHTML = "<strong>" + window.__v948_site + "</strong> [" + (isBeta ? "PIEDMONT-EAST RACKS 33-64" : "GREENSBORO-WEST RACKS 01-32") + "]";
      }
    };
    bar.appendChild(sBtn);
  }
})();

(function(){
  if(window.__v948_active) return;
  window.__v948_active = true;

  const bar = document.getElementById("v945-bar");
  const modal = document.getElementById("v947-modal");
  const body = document.getElementById("v947-body");
  window.__v948_site = "DC-ALPHA";

  // 1. Add [LEDGER] tab inside existing [AUDIT] modal
  if(modal && body){
    const headerBtns = modal.querySelector("div > div");
    if(headerBtns && !document.getElementById("v948-tab-ledger")){
      const lBtn = document.createElement("button");
      lBtn.id = "v948-tab-ledger";
      lBtn.innerText = "LEDGER :8395";
      lBtn.style.cssText = "background:#09192b;border:1px solid #ffaa00;color:#ffaa00;padding:2px 7px;margin-right:8px;cursor:pointer;";
      lBtn.onclick = async () => {
        body.textContent = "Fetching live SQLite WAL snapshots from :8395...";
        try {
          const r = await fetch("http://localhost:8395/");
          const d = await r.json();
          body.textContent = JSON.stringify(d, null, 2);
        } catch(e) {
          body.textContent = "Error reading :8395 WAL ledger: " + e;
        }
      };
      headerBtns.insertBefore(lBtn, headerBtns.lastElementChild);
    }
  }

  // 2. Add [DC-ALPHA / DC-BETA] 32-Rack Floor Switcher
  if(bar && !document.getElementById("v948-site-btn")){
    const sBtn = document.createElement("button");
    sBtn.id = "v948-site-btn";
    sBtn.innerText = "SITE: DC-ALPHA";
    sBtn.style.cssText = "background:#09192b;border:1px solid #b86bff;color:#b86bff;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
    sBtn.onclick = () => {
      const isBeta = window.__v948_site === "DC-ALPHA";
      window.__v948_site = isBeta ? "DC-BETA" : "DC-ALPHA";
      sBtn.innerText = "SITE: " + window.__v948_site;
      sBtn.style.borderColor = isBeta ? "#ffaa00" : "#b86bff";
      sBtn.style.color = isBeta ? "#ffaa00" : "#b86bff";

      const S = window.__v945;
      if(S && S.racks){
        S.racks.forEach((rk, i) => {
          rk.material.color.setHex(isBeta ? 0x1e1035 : 0x0d1b2a);
          rk.userData.site = window.__v948_site;
          rk.userData.globalRack = isBeta ? (i + 33) : (i + 1);
        });
      }
      const top = document.getElementById("v945-top");
      if(top && top.firstElementChild){
        top.firstElementChild.innerHTML = "<strong>" + window.__v948_site + "</strong> [" + (isBeta ? "PIEDMONT-EAST RACKS 33-64" : "GREENSBORO-WEST RACKS 01-32") + "]";
      }
    };
    bar.appendChild(sBtn);
  }
})();

(function(){
  if(document.getElementById("v947-modal")) return;
  const bar = document.getElementById("v945-bar");
  const top = document.getElementById("v945-top");

  const modal = document.createElement("div");
  modal.id = "v947-modal";
  modal.style.cssText = "display:none;position:fixed;inset:44px 12px 52px 12px;z-index:10001;background:rgba(4,11,22,0.97);border:1px solid #00ff9d;border-radius:8px;padding:12px;color:#e0f7ff;font:11px/1.45 monospace;overflow:auto;box-shadow:0 0 24px rgba(0,255,157,0.3);";
  modal.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #00ff9d55;padding-bottom:6px;margin-bottom:8px;'><strong style='color:#00ff9d;'>ASTRA MESH AUDIT & README VIEWER</strong><div><button id='v947-tab-json' style='background:#09192b;border:1px solid #00f0ff;color:#00f0ff;padding:2px 7px;margin-right:4px;cursor:pointer;'>AUDIT JSON</button><button id='v947-tab-md' style='background:#09192b;border:1px solid #b86bff;color:#b86bff;padding:2px 7px;margin-right:8px;cursor:pointer;'>README.MD</button><button id='v947-close' style='background:none;border:1px solid #ff4466;color:#ff4466;padding:2px 7px;cursor:pointer;'>X</button></div></div><pre id='v947-body' style='white-space:pre-wrap;margin:0;color:#bff5ff;'>Loading...</pre>";
  document.body.appendChild(modal);

  let cacheJson = "Loading audit...", cacheMd = "Loading README...";
  async function loadDocs(){
    try { const r1 = await fetch("/reports/v945_mesh_audit.json"); if(r1.ok) cacheJson = await r1.text(); } catch(e){}
    try { const r2 = await fetch("/README.md"); if(r2.ok) cacheMd = await r2.text(); } catch(e){}
    document.getElementById("v947-body").textContent = cacheJson;
  }

  document.getElementById("v947-tab-json").onclick = () => { document.getElementById("v947-body").textContent = cacheJson; };
  document.getElementById("v947-tab-md").onclick = () => { document.getElementById("v947-body").textContent = cacheMd; };
  document.getElementById("v947-close").onclick = () => { modal.style.display = "none"; };

  if(bar){
    const btn = document.createElement("button");
    btn.innerText = "AUDIT";
    btn.style.cssText = "background:#09192b;border:1px solid #00ff9d;color:#00ff9d;font:10px monospace;padding:4px 6px;border-radius:4px;cursor:pointer;";
    btn.onclick = () => {
      const open = modal.style.display === "block";
      modal.style.display = open ? "none" : "block";
      if(!open) loadDocs();
    };
    bar.appendChild(btn);
  }

  let ticker = document.getElementById("v947-ticker");
  if(!ticker && top){
    ticker = document.createElement("span");
    ticker.id = "v947-ticker";
    ticker.style.cssText = "color:#00ff9d;font-weight:bold;";
    ticker.innerText = "BLK:-- | ASTRA:--";
    top.appendChild(ticker);
  }

  async function pollSettlement(){
    try {
      const r = await fetch("http://localhost:8396/");
      const d = await r.json();
      if(ticker) ticker.innerText = "BLK:#" + (d.block_height || 1000) + " (" + (d.confirmed_txs || 0) + " TX) | " + (d.astra_credits || 0) + " ASTRA";
    } catch(e){}
  }
  pollSettlement();
  setInterval(pollSettlement, 5000);
})();

(function(){if(window.__v1085_beta_hook)return;window.__v1085_beta_hook=true;const orig=window.__v945_inspect;window.__v945_inspect=function(kind,idx){if(typeof orig==="function")orig(kind,idx);const c=document.getElementById("v945-card");if(kind==="RACK"&&idx>=0&&c&&window.__v948_site==="DC-BETA"){const rn=String(idx+33).padStart(2,"0");const aisle="PIEDMONT-AISLE-0"+(Math.floor(idx/8)+5);const ch=String((idx%32)+1).padStart(2,"0");const opt=(-1.8-(idx%5)*0.15).toFixed(2);const kw=(15.4+(idx%6)*0.9).toFixed(1);c.style.borderColor="#ffaa00";c.innerHTML="<div style=\"display:flex;justify-content:space-between;border-bottom:1px solid #ffaa0055;padding-bottom:3px;margin-bottom:5px;\"><strong style=\"color:#ffaa00;\">[RACK-"+rn+"] "+aisle+"</strong><button onclick=\"window.__v945_inspect('',-1)\" style=\"background:none;border:1px solid #ffaa00;color:#ffaa00;cursor:pointer;padding:0 4px;\">X</button></div><div>SITE: <span style=\"color:#b86bff;\">DC-BETA (PIEDMONT-EAST)</span></div><div>DWDM: <span style=\"color:#00f0ff;\">3.2 Tb/s C-BAND CH-"+ch+" ("+opt+" dBm)</span></div><div>LOAD: <span style=\"color:#00ff9d;\">"+kw+" kW</span> | BFD: <span style=\"color:#00ff9d;\">SUB-50ms LOCK</span></div>";}};})();

;(function(){if(window.__v1088_mem)return;window.__v1088_mem=true;const d=document.createElement("div");d.style="position:fixed;bottom:10px;left:10px;z-index:9998;background:rgba(6,14,24,.9);border:1px solid #00f0ff;color:#00f0ff;font:11px monospace;padding:6px 10px;border-radius:4px;display:flex;gap:8px;align-items:center";d.innerHTML="<span id=v1088_txt>MEM-GOV: SYNCING...</span><button id=v1088_btn style='background:#00f0ff;color:#000;border:0;padding:2px 6px;font:bold 10px monospace;cursor:pointer'>RECLAIM</button>";document.body.appendChild(d);const poll=async(f=0)=>{try{const r=await fetch("http://localhost:8088'"+(f?"?reclaim=1":""));const j=await r.json();document.getElementById("v1088_txt").textContent=`${j.governor_mode} | RAM ${j.host_ram_used_pct}% (${j.host_ram_avail_mb}MB) | HBM3e ${j.tier1_hbm3e_bw_gbs}GB/s | CXL ${j.tier3_cxl_pooled_gb}GB | TOP :${j.top_rss_node?.port||8321} (${j.top_rss_node?.rss_mb||0}MB) | KV:${j.kv_cache_policy?.kv_precision||'FP16'}`;}catch(e){}};document.getElementById("v1088_btn").onclick=()=>poll(1);poll(0);setInterval(()=>poll(0),15000);})();

;(function(){
  if(window.__v1090_board) return; window.__v1090_board = true;
  const box = document.createElement("div");
  box.id = "v1090-devboard-rss";
  box.style = "position:fixed;bottom:46px;left:10px;z-index:9998;background:rgba(6,14,24,0.92);border:1px solid #1e3a5f;color:#d8f8ff;font:11px monospace;padding:8px 10px;border-radius:4px;min-width:290px";
  box.innerHTML = "<div style='color:#00f0ff;font-weight:bold;margin-bottom:4px;display:flex;justify-content:space-between'><span>TOP-5 PORT RSS (CEILING 250MB)</span><span style='color:#00ff9d'>0 CLOSED</span></div><div id='v1090-b-list'>Loading nodes...</div>";
  document.body.appendChild(box);
  async function syncBoard(){
    try{
      const r = await fetch("http://localhost:8088'");
      const j = await r.json();
      const html = (j.port_rss_top5||[]).map((x,i)=>`<div style='display:flex;justify-content:space-between;border-top:1px solid #10243e;padding:2px 0'><span>#${i+1} :${x.port} (PID ${x.pid})</span><span style='color:${x.rss_mb>250?"#ffaa00":"#00ff9d"}'>${x.rss_mb} MB ${x.rss_mb>250?"[TRIM]":"[LIVE]"}</span></div>`).join("");
      if(html) document.getElementById("v1090-b-list").innerHTML = html;
    }catch(e){}
  }
  syncBoard(); setInterval(syncBoard, 10000);
})();

;(function(){
  if(window.__v1091_drone) return; window.__v1091_drone = true;
  const el = document.createElement("div");
  el.id = "v1091-drone-hud";
  el.style = "position:fixed;bottom:10px;right:10px;z-index:9998;background:rgba(6,14,24,0.92);border:1px solid #00ff9d;color:#d8f8ff;font:11px monospace;padding:6px 10px;border-radius:4px;display:flex;gap:8px;align-items:center";
  el.innerHTML = "<span id='v1091-d-txt'>DRONE-VAULT: SCANNING UNCLAIMED...</span><button id='v1091-d-btn' style='background:#00ff9d;color:#000;border:0;padding:2px 6px;font:bold 10px monospace;cursor:pointer'>CLAIM SWEEP</button>";
  document.body.appendChild(el);
  async function sweepDrone(){
    try{
      const r = await fetch("http://localhost:8088'");
      const j = await r.json();
      const p = j.latest_packet || {};
      const v = j.vault_totals || {};
      document.getElementById("v1091-d-txt").textContent = `${p.drone_id||"UAV"} +${p.unclaimed_amount||0} | CREDITED: ${j.credited_ledger?.cumulative_credited||v.total_recovered_tokens||0} | 84532 BLK:${j.base_sepolia_84532?.block_number||0} (${j.base_sepolia_84532?.wallet_eth_balance||0} ETH) | TX:${(j.unsigned_eip1559_claim_tx?.data||"").slice(0,12)}...`;
    }catch(e){}
  }
  document.getElementById("v1091-d-btn").onclick = sweepDrone;
  sweepDrone(); setInterval(sweepDrone, 15000);
})();

;(function(){
  if(window.__v1092_3d) return; window.__v1092_3d = true;
  function attachDrones(){
    const sc = window.scene || window.__astraScene;
    if(!sc || !window.THREE){ setTimeout(attachDrones, 1500); return; }
    const grp = new THREE.Group();
    grp.name = "v1092_drone_swarm";
    const drones = [];
    const colors = [0x00ff9d, 0x00f0ff, 0xffaa00, 0x38bdf8];
    for(let i=0;i<4;i++){
      const uav = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({color: colors[i], wireframe: false})
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.92, 24),
        new THREE.MeshBasicMaterial({color: 0x00ff9d, side: THREE.DoubleSide})
      );
      ring.rotation.x = Math.PI / 2;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.35, 8.5, 12, 1, true),
        new THREE.MeshBasicMaterial({color: 0x00ff9d, transparent: true, opacity: 0.28})
      );
      beam.position.y = -4.25;
      uav.add(body, ring, beam);
      uav.position.set((i%2===0?-10:10), 8.5 + i*0.4, -12 + i*8);
      grp.add(uav);
      drones.push({mesh: uav, beam: beam, phase: i * 1.57, radius: 11 + i*1.5, y: 8.5 + i*0.4});
    }
    const pathGeo = new THREE.RingGeometry(11.8, 12.05, 64);
    const pathMat = new THREE.MeshBasicMaterial({color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.25});
    const orbit = new THREE.Mesh(pathGeo, pathMat);
    orbit.rotation.x = Math.PI / 2;
    orbit.position.y = 8.8;
    grp.add(orbit);
    sc.add(grp);

    let t = 0;
    function tick(){
      t += 0.012;
      drones.forEach((d, idx) => {
        const a = t + d.phase;
        d.mesh.position.x = Math.cos(a) * d.radius;
        d.mesh.position.z = Math.sin(a) * (d.radius * 0.85);
        d.mesh.position.y = d.y + Math.sin(t * 2 + idx) * 0.35;
        d.mesh.rotation.y += 0.04;
        d.beam.material.opacity = 0.16 + 0.18 * Math.abs(Math.sin(t * 1.5 + idx));
      });
      requestAnimationFrame(tick);
    }
    tick();
  }
  attachDrones();
})();

;(function(){
  if(window.__v1093_vac) return; window.__v1093_vac = true;
  const el = document.createElement("div");
  el.id = "v1093-vac-hud";
  el.style = "position:fixed;top:10px;right:10px;z-index:9998;background:rgba(6,14,24,0.92);border:1px solid #a855f7;color:#f3e8ff;font:11px monospace;padding:6px 10px;border-radius:4px;display:flex;gap:8px;align-items:center";
  el.innerHTML = "<span id='v1093-v-txt'>VACUUM-SYNC: LOCKING...</span><button id='v1093-v-btn' style='background:#a855f7;color:#fff;border:0;padding:2px 6px;font:bold 10px monospace;cursor:pointer'>SYNC</button>";
  document.body.appendChild(el);
  async function syncVac(){
    try{
      const r = await fetch("http://localhost:8088'");
      const j = await r.json();
      const rel = j.active_relay || {};
      document.getElementById("v1093-v-txt").textContent = `${j.sync_status} | ${rel.node||"SOL-L1"} (${rel.au_dist||0} AU) | DRIFT:${j.quantum_clock_drift_ns||0}ns | ROOT:${(j.merkle_vacuum_root||"").slice(0,10)}`;
    }catch(e){}
  }
  document.getElementById("v1093-v-btn").onclick = syncVac;
  syncVac(); setInterval(syncVac, 15000);
})();

;(function(){
  if(window.__v1097_rtsa) return; window.__v1097_rtsa = true;
  const el = document.createElement("div");
  el.id = "v1097-rtsa-pill";
  el.style = "position:fixed;top:10px;left:10px;z-index:9998;background:rgba(6,14,24,0.92);border:1px solid #38bdf8;color:#e0f2fe;font:11px monospace;padding:6px 10px;border-radius:4px;display:flex;gap:8px;align-items:center";
  el.innerHTML = "<span id='v1097-r-txt'>RTSA :8088: PROBING...</span><a href='http://localhost:8088'' target='_blank' style='background:#38bdf8;color:#050b14;border:0;padding:2px 6px;font:bold 10px monospace;text-decoration:none;border-radius:2px'>INSPECT</a>";
  document.body.appendChild(el);
  async function pollRtsa(){
    try{
      const r = await fetch("http://localhost:8088'");
      const j = await r.json();
      document.getElementById("v1097-r-txt").textContent = `RTSA :8088 [${j.magic||"RTSA"} v${j.proto_ver||2}] SEQ:${j.seq||0} | ${j.status||"ACTIVE"}`;
    }catch(e){}
  }
  pollRtsa(); setInterval(pollRtsa, 10000);
})();

;(function(){
  if (window.__v1143_loaded) return; window.__v1143_loaded = true;
  ["ad_defense_hud_v1098.js","dc_fabric_hud_v1102.js","sdn_hud_v1120.js","multidomain_3d_v1115.js","mesh_audit120_v1131.js"].forEach(function(f){
    var s = document.createElement("script");
    s.src = "http://localhost:8090/static/" + f;
    document.body.appendChild(s);
  });
})();
