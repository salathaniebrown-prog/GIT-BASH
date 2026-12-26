(function () {
  if (window.__v796TriadPodsLoaded) return;
  window.__v796TriadPodsLoaded = true;

  const SYSTEMS = [
    {
      id: "COLOSSUS-H100-DC1",
      label: "xAI COLOSSUS H100",
      sub: "Multi-1000x Liquid H100 | 3.2Tb/s",
      color: 0x00f0ff,
      hex: "#00f0ff",
      pos: [-6.5, 1.5, -4.0]
    },
    {
      id: "WINBOT-TR96-DC2",
      label: "INWIN WINBOT TR96",
      sub: "96-Core Threadripper + NVIDIA RTX",
      color: 0xa855f7,
      hex: "#a855f7",
      pos: [0.0, 1.5, -4.0]
    },
    {
      id: "EAGLE-EYES-FLY-DC3",
      label: "EAGLE EYES FLY POWER DC",
      sub: "Unified H100 + TR96 + RTX + Sat/Crypto",
      color: 0x22c55e,
      hex: "#22c55e",
      pos: [6.5, 1.5, -4.0]
    }
  ];

  const podMeshes = Array.of();
  const photonPulses = Array.of();
  let podsSpawned = false;
  let lastBeamRefresh = 0;

  function flyToSystem(sysObj, mesh) {
    const cam = window.camera || window.__astraCamera;
    const controls = window.controls || window.__astraControls;
    if (!cam || typeof THREE === "undefined") return;

    const target = mesh ? mesh.position.clone() : new THREE.Vector3(...sysObj.pos);
    const endPos = target.clone().add(new THREE.Vector3(0, 2.2, 5.0));
    const startPos = cam.position.clone();
    const startLook = (controls && controls.target) ? controls.target.clone() : new THREE.Vector3(0, 0, 0);
    const t0 = performance.now();

    function anim(now) {
      const p = Math.min((now - t0) / 650, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      cam.position.lerpVectors(startPos, endPos, ease);
      if (controls && controls.target) {
        controls.target.lerpVectors(startLook, target, ease);
        if (typeof controls.update === "function") controls.update();
      } else {
        cam.lookAt(target);
      }
      if (p < 1) requestAnimationFrame(anim);
    }
    requestAnimationFrame(anim);
  }

  function triggerOpticalPulseWave() {
    lastBeamRefresh = performance.now();
    photonPulses.forEach((p, idx) => {
      p.progress = (idx * 0.18) % 1.0;
      p.boost = 1.85;
    });
  }

  function trySpawnTriadPods() {
    if (podsSpawned) return;
    const scene = window.scene || window.__astraScene;
    if (!scene || typeof THREE === "undefined") return;
    podsSpawned = true;

    const group = new THREE.Group();
    group.name = "TriadEqualPowerDatacenters";

    SYSTEMS.forEach((sys) => {
      const geo = sys.id.includes("WINBOT")
        ? new THREE.OctahedronGeometry(0.95, 1)
        : new THREE.BoxGeometry(1.5, 2.1, 1.5);
      const mat = new THREE.MeshStandardMaterial({
        color: sys.color,
        emissive: sys.color,
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.25
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...sys.pos);
      mesh.userData = {
        type: "TRIAD_DATACENTER_POD",
        systemId: sys.id,
        label: sys.label,
        specs: sys.sub
      };
      group.add(mesh);
      podMeshes.push(mesh);
    });

    // Dual optical fiber links: DC-01 <-> DC-02 <-> DC-03 and arched DC-01 <-> DC-03 DWDM trunk
    const links = [
      { a: new THREE.Vector3(...SYSTEMS.at(0).pos), b: new THREE.Vector3(...SYSTEMS.at(1).pos), color: 0x00f0ff, arc: 0.0 },
      { a: new THREE.Vector3(...SYSTEMS.at(1).pos), b: new THREE.Vector3(...SYSTEMS.at(2).pos), color: 0x22c55e, arc: 0.0 },
      { a: new THREE.Vector3(...SYSTEMS.at(0).pos), b: new THREE.Vector3(...SYSTEMS.at(2).pos), color: 0xa855f7, arc: 1.85 }
    ];

    links.forEach((lnk) => {
      const mid = lnk.a.clone().lerp(lnk.b, 0.5);
      mid.y += lnk.arc;
      const curve = new THREE.QuadraticBezierCurve3(lnk.a, mid, lnk.b);
      const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.045, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: lnk.color,
        transparent: true,
        opacity: 0.48
      });
      group.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Spawn 2 bidirectional photon packets per optical conduit
      for (let dir of [1, -1]) {
        const pMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 12, 12),
          new THREE.MeshBasicMaterial({ color: lnk.color, transparent: true, opacity: 0.55 })
        );
        pMesh.add(halo);
        group.add(pMesh);
        photonPulses.push({
          mesh: pMesh,
          curve: curve,
          dir: dir,
          progress: dir > 0 ? 0.1 : 0.9,
          speed: 0.0085,
          boost: 1.0
        });
      }
    });

    scene.add(group);

    function animateBeams() {
      requestAnimationFrame(animateBeams);
      const now = performance.now();
      const surge = Math.max(1.0, 2.2 - (now - lastBeamRefresh) / 1400);

      podMeshes.forEach((m, idx) => {
        m.rotation.y += 0.006 + idx * 0.001;
        if (m.material) {
          m.material.emissiveIntensity = 0.45 + 0.25 * Math.sin(now * 0.003 + idx) * surge;
        }
      });

      photonPulses.forEach((p) => {
        p.progress += p.speed * p.dir * surge;
        if (p.progress > 1) p.progress -= 1;
        if (p.progress < 0) p.progress += 1;
        const pt = p.curve.getPointAt(p.progress);
        p.mesh.position.copy(pt);
        const s = 0.85 + 0.45 * surge;
        p.mesh.scale.set(s, s, s);
      });
    }
    animateBeams();
  }

  setInterval(trySpawnTriadPods, 1000);

  window.addEventListener("pointerdown", function (ev) {
    if (!ev.target || ev.target.tagName !== "CANVAS") return;
    const cam = window.camera || window.__astraCamera;
    if (!cam || podMeshes.length === 0 || typeof THREE === "undefined") return;

    const rect = ev.target.getBoundingClientRect();
    const ptr = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ptr, cam);
    const hits = rc.intersectObjects(podMeshes, false);
    if (hits.length > 0) {
      const hit = hits.at(0).object;
      const sysObj = SYSTEMS.find((s) => s.id === hit.userData.systemId) || SYSTEMS.at(0);
      flyToSystem(sysObj, hit);
    }
  }, { passive: true });

  const panel = document.createElement("div");
  panel.id = "v796-permanent-fleet-hud";
  panel.style.cssText = [
    "position:fixed",
    "bottom:42px",
    "right:10px",
    "z-index:99998",
    "background:rgba(5,14,24,0.94)",
    "border:1px solid #38bdf8",
    "color:#e0f2fe",
    "font:500 10.5px/1.4 monospace",
    "padding:8px 10px",
    "border-radius:4px",
    "max-width:360px",
    "box-shadow:0 0 14px rgba(56,189,248,0.28)"
  ].join(";");

  panel.innerHTML = `
    <div style="color:#38bdf8;font-weight:700;margin-bottom:4px">TRIAD EQUAL-POWER DC MESH (:8395/fleet)</div>
    <div id="v796-rows"></div>
  `;

  const mount = () => {
    if (!document.body || document.getElementById(panel.id)) return;
    document.body.appendChild(panel);
    const rows = document.getElementById("v796-rows");
    SYSTEMS.forEach((sys, i) => {
      const btn = document.createElement("div");
      btn.style.cssText = `cursor:pointer;padding:3px 5px;margin-top:3px;border-left:3px solid ${sys.hex};background:rgba(255,255,255,0.04)`;
      btn.innerHTML = `<b>[${i + 1}] ${sys.label}</b> <span id="v796-t-${i}" style="color:#94a3b8">| 24.2°C · SYNC</span><br><span style="color:#cbd5e1">${sys.sub}</span>`;
      btn.onclick = () => flyToSystem(sys, podMeshes.at(i));
      rows.appendChild(btn);
    });
  };
  document.addEventListener("DOMContentLoaded", mount);
  mount();

  async function pollFleet() {
    try {
      const r = await fetch("http://localhost:8395/fleet");
      const d = await r.json();
      triggerOpticalPulseWave();
      (d.systems || Array.of()).forEach((s, i) => {
        const el = document.getElementById(`v796-t-${i}`);
        const lt = s.live_telemetry || {};
        if (el) {
          el.textContent = `| ${lt.coolant_temp_c || 24.2}°C · ${lt.crypto_workers_active || 16}W · ${s.power_parity_pct || 100}%`;
        }
      });
    } catch (_) {}
  }
  pollFleet();
  setInterval(pollFleet, 8000);
})();
