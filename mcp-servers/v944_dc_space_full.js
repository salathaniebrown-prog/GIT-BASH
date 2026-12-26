(function(){
  if(document.getElementById("v944-top")) return;
  Array.of("v935-spine-hud","v936-spine-hud","v938-spine-hud","v939-top-bar","v940-top-bar","v940-toolbar","v940-beacon-card","v942-top-bar","v942-toolbar","v942-beacon-card").forEach(id => {
    const el = document.getElementById(id); if(el) el.remove();
  });

  const topBar = document.createElement("div");
  topBar.id = "v944-top";
  topBar.style.cssText = "position:fixed;top:6px;left:6px;right:6px;z-index:9999;background:rgba(4,10,20,0.92);border:1px solid #00f0ff;color:#00ff9d;font:11px/1.35 monospace;padding:6px 10px;border-radius:6px;pointer-events:none;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;";
  topBar.innerText = "DC-ALPHA // BOOTING FLOOR RACKS + ORBITAL SPACE MESH...";
  document.body.appendChild(topBar);

  const wfPanel = document.createElement("div");
  wfPanel.id = "v944-wf";
  wfPanel.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(4,10,20,0.92);border:1px solid #b86bff;color:#e0f7ff;font:10px/1.4 monospace;padding:7px 9px;border-radius:6px;pointer-events:none;min-width:215px;";
  wfPanel.innerText = "3-WORKFLOW MESH TEST // PROBING...";
  document.body.appendChild(wfPanel);

  const toolbar = document.createElement("div");
  toolbar.id = "v944-bar";
  toolbar.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:10000;background:rgba(4,10,20,0.92);border:1px solid #00f0ff;padding:5px 7px;border-radius:6px;display:flex;flex-wrap:wrap;gap:4px;max-width:320px;";
  document.body.appendChild(toolbar);

  const card = document.createElement("div");
  card.id = "v944-card";
  card.style.cssText = "display:none;position:fixed;top:48px;right:10px;z-index:10000;background:rgba(5,14,26,0.95);border:1px solid #00ff9d;color:#e0f7ff;font:11px/1.45 monospace;padding:9px 11px;border-radius:6px;min-width:240px;max-width:300px;";
  document.body.appendChild(card);

  window.__v944 = { mode: "OVERVIEW", sel: -1, tour: false, hud: true, speed: 1.0, beacons: Array.of(), beams: Array.of(), d8401: null, d8403: null, d8405: null };
  const S = window.__v944;

  const nodes = Array.of(
    { tag: "01", name: "Blackwell 9995WX", port: 8402, info: "Host /proc CPU & FP4 Master" },
    { tag: "02", name: "VRLA 4x PRO 6000", port: 8403, info: "Live Host RAM & Compute Pool" },
    { tag: "03", name: "Yangcom 6x PRO 6000", port: 8403, info: "Storage & SQLite WAL Engine" },
    { tag: "04", name: "Microless 4x", port: 8405, info: "Repo SHA-256 Merkle Verifier" },
    { tag: "05", name: "NBPC 4x", port: 8401, info: "Hybrid PC Worker Offload Bridge" }
  );

  window.__v944_select = function(idx){
    S.sel = idx;
    S.mode = idx >= 0 ? "BEACON" : "OVERVIEW";
    S.beacons.forEach((m, i) => m.scale.setScalar(i === idx ? 1.65 : 1.0));
    if(idx < 0 || !S.hud){ card.style.display = "none"; return; }
    const n = nodes[idx];
    let live = n.info;
    if(idx === 0 && S.d8403) live = "CPU LOAD: " + S.d8403.cpu_pct + "%";
    if(idx === 1 && S.d8403) live = "RAM: " + S.d8403.ram_used + " / " + S.d8403.ram_tot + " GB";
    if(idx === 2 && S.d8403) live = "DISK FREE: " + S.d8403.disk_free + " GB";
    if(idx === 3 && S.d8405) live = "MERKLE: " + String(S.d8405.merkle).slice(0, 14) + "...";
    if(idx === 4 && S.d8401) live = "BRIDGE: " + S.d8401.mode;
    card.innerHTML = "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #00ff9d44;padding-bottom:3px;margin-bottom:5px;'><strong style='color:#00ff9d;'>[" + n.tag + "] " + n.name + "</strong><button onclick='window.__v944_select(-1)' style='background:none;border:1px solid #00f0ff;color:#00f0ff;cursor:pointer;padding:0 4px;'>X</button></div><div>PORT: :" + n.port + " | <span style='color:#ffaa00;'>" + live + "</span></div>";
    card.style.display = "block";
  };
  function buildScene(){
    if(!window.THREE || !window.scene || window.scene.getObjectByName("v944_full_world")) return;
    Array.of("v935_merkle_fleet_beacons","v938_merkle_fleet_beacons","v939_merkle_fleet_beacons","v940_merkle_fleet_beacons","v942_live_beacons").forEach(n => {
      const o = window.scene.getObjectByName(n); if(o) window.scene.remove(o);
    });
    if(window.renderer && window.renderer.setPixelRatio) window.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const root = new THREE.Group();
    root.name = "v944_full_world";

    // Zone 1: Datacenter Floor & 32 Non-Overlapping Server Racks (y = 0..2.4, x = +-4.5, +-9.0)
    const grid = new THREE.GridHelper(34, 34, 0x00f0ff, 0x0a253a);
    root.add(grid);

    const rackGeo = new THREE.BoxGeometry(1.1, 2.3, 1.4);
    const rackMat = new THREE.MeshStandardMaterial({ color: 0x0d1b2a, metalness: 0.7, roughness: 0.3 });
    const ledGeo = new THREE.BoxGeometry(0.85, 0.08, 1.44);
    const rowsX = Array.of(-9.0, -4.5, 4.5, 9.0);
    for(let r = 0; r < rowsX.length; r++){
      for(let c = 0; c < 8; c++){
        const z = -12.25 + (c * 3.5);
        const rack = new THREE.Mesh(rackGeo, rackMat);
        rack.position.set(rowsX[r], 1.15, z);
        root.add(rack);
        const led = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: (r + c) % 2 === 0 ? 0x00ff9d : 0x00f0ff }));
        led.position.set(rowsX[r], 1.85, z);
        root.add(led);
      }
    }

    // Zone 2: Deep-Space Starfield Dome (radius 55..85)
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

    // Zone 3: High-Orbit Space Beacons & Laser Lattice (y = +9.5, radius = 15..18 — zero floor overlap)
    const cols = Array.of(0x00ff9d, 0x00f0ff, 0xffaa00, 0xb86bff, 0xff3377);
    const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.8 }));
    hub.position.set(0, 9.5, 0);
    root.add(hub);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(16.5, 0.06, 12, 96), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 9.5;
    root.add(halo);

    for(let i = 0; i < 5; i++){
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.9 }));
      m.userData = { idx: i, ang: (i * Math.PI * 2) / 5, rad: 15.0 + (i * 0.7), spd: 0.008 + (i * 0.0015) };
      root.add(m); S.beacons.push(m);

      const lg = new THREE.BufferGeometry().setFromPoints(Array.of(new THREE.Vector3(0, 9.5, 0), new THREE.Vector3(0, 9.5, 0)));
      const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: cols[i], transparent: true, opacity: 0.6 }));
      root.add(ln); S.beams.push(ln);
    }

    window.scene.add(root);

    (function loop(){
      requestAnimationFrame(loop);
      hub.rotation.y += 0.01;
      for(let i = 0; i < S.beacons.length; i++){
        const m = S.beacons[i];
        m.userData.ang += m.userData.spd * S.speed;
        m.position.set(Math.cos(m.userData.ang) * m.userData.rad, 9.5 + Math.sin(m.userData.ang * 2) * 1.1, Math.sin(m.userData.ang) * m.userData.rad);
        m.rotation.y += 0.03;
        const arr = S.beams[i].geometry.attributes.position.array;
        arr[3] = m.position.x; arr[4] = m.position.y; arr[5] = m.position.z;
        S.beams[i].geometry.attributes.position.needsUpdate = true;
      }
      if(!window.camera) return;
      if(S.mode === "BEACON" && S.sel >= 0 && S.beacons[S.sel]){
        const t = S.beacons[S.sel].position;
        window.camera.position.lerp(new THREE.Vector3(t.x * 1.32, t.y + 3.0, t.z * 1.32), 0.045);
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

  addB("FLOOR", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v944_select(-1); S.mode = "FLOOR"; });
  addB("SPACE", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v944_select(-1); S.mode = "SPACE"; });
  addB("ALL", () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v944_select(-1); S.mode = "OVERVIEW"; });
  nodes.forEach((n, i) => addB(n.tag, () => { S.tour = false; if(tourTmr) clearInterval(tourTmr); window.__v944_select(i); }));
  addB("TOUR", () => {
    S.tour = !S.tour; if(tourTmr) clearInterval(tourTmr);
    if(S.tour){ let k = 0; window.__v944_select(0); tourTmr = setInterval(() => { k = (k + 1) % 5; window.__v944_select(k); }, 5500); }
    else { window.__v944_select(-1); }
  });
  addB("TEST 3WF", () => runDeploymentTest());
  const hudB = addB("HUD", () => {
    S.hud = !S.hud;
    topBar.style.display = S.hud ? "flex" : "none";
    wfPanel.style.display = S.hud ? "block" : "none";
    card.style.display = (S.hud && S.sel >= 0) ? "block" : "none";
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
      probe("http://localhost:8321/v944_dc_space_full.js"),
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
    if(S.sel >= 0) window.__v944_select(S.sel);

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
