(function () {
  if (window.__ASTRA_V204_ACTIVE) return;
  window.__ASTRA_V204_ACTIVE = true;

  let running = false;
  let legIdx = 0;
  let legT = 0;
  let startPos = { x: 0, z: 0 };
  let roverMesh = null;

  function ensureRover(scene) {
    if (!window.THREE || roverMesh) return;
    const geo = new THREE.ConeGeometry(0.16, 0.38, 12);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    roverMesh = new THREE.Mesh(geo, mat);
    roverMesh.position.y = 0.14;
    roverMesh.visible = false;
    scene.add(roverMesh);
  }

  function sendLegTwist(fromPt, toPt) {
    const dx = toPt.x - fromPt.x;
    const dz = toPt.z - fromPt.z;
    const dist = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, -dz);
    fetch("http://localhost:8310/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "ros2.publish_twist",
        params: {
          linear: { x: Number(Math.min(1.2, dist * 0.3).toFixed(2)), y: 0, z: 0 },
          angular: { x: 0, y: 0, z: Number(Math.max(-1.5, Math.min(1.5, yaw)).toFixed(2)) }
        }
      })
    }).catch(function () {});
  }

  function startRun(btn) {
    const q = window.ASTRA_WP_QUEUE || Array.of();
    if (running) {
      running = false;
      btn.textContent = "RUN PATH";
      return;
    }
    if (q.length === 0) {
      btn.textContent = "NO WPS";
      setTimeout(function () { btn.textContent = "RUN PATH"; }, 1200);
      return;
    }
    running = true;
    legIdx = 0;
    legT = 0;
    startPos = { x: 0, z: 0 };
    btn.textContent = "STOP PATH";
    sendLegTwist(startPos, q.at(0));
  }

  function attachBtn() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v204-run")) return;
    const btn = document.createElement("button");
    btn.id = "astra-v204-run";
    btn.textContent = "RUN PATH";
    btn.style.cssText = "background:#2a2108;color:#ffd166;border:1px solid #ffd166;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    btn.onclick = function () { startRun(btn); };
    bar.appendChild(btn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      ensureRover(scene);
      if (!running || !roverMesh) return;
      const q = window.ASTRA_WP_QUEUE || Array.of();
      if (legIdx >= q.length) {
        running = false;
        const btn = document.getElementById("astra-v204-run");
        if (btn) btn.textContent = "RUN PATH";
        return;
      }
      const target = q.at(legIdx);
      roverMesh.visible = true;
      legT += 0.025;
      const cx = startPos.x + (target.x - startPos.x) * Math.min(1, legT);
      const cz = startPos.z + (target.z - startPos.z) * Math.min(1, legT);
      roverMesh.position.set(cx, 0.14, cz);
      roverMesh.lookAt(target.x, 0.14, target.z);
      window.ASTRA_TELEMETRY = window.ASTRA_TELEMETRY || {};
      window.ASTRA_TELEMETRY.pose = { x: cx, y: 0, z: cz };

      if (legT >= 1) {
        startPos = { x: target.x, z: target.z };
        legIdx++;
        legT = 0;
        if (legIdx < q.length) sendLegTwist(startPos, q.at(legIdx));
      }
    });
  }

  setInterval(attachBtn, 800);
})();
