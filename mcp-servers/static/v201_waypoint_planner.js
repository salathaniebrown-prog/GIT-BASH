(function () {
  if (window.__ASTRA_V201_ACTIVE) return;
  window.__ASTRA_V201_ACTIVE = true;

  let enabled = false;
  let activeCam = null;
  let marker = null;
  let pathLine = null;

  function ensureVisuals(scene) {
    if (!window.THREE || marker) return;
    const geo = new THREE.RingGeometry(0.18, 0.32, 24);
    const mat = new THREE.MeshBasicMaterial({ color: 0x00ff99, side: THREE.DoubleSide });
    marker = new THREE.Mesh(geo, mat);
    marker.rotation.x = -Math.PI / 2;
    marker.visible = false;
    scene.add(marker);

    const lineGeo = new THREE.BufferGeometry().setFromPoints(Array.of(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, 0.05, 0)));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x00ff99 });
    pathLine = new THREE.Line(lineGeo, lineMat);
    pathLine.visible = false;
    scene.add(pathLine);
  }

  async function publishTwist(x, z) {
    const dist = Math.hypot(x, z);
    const yaw = Math.atan2(x, -z);
    const linearX = Math.min(1.2, dist * 0.25);
    const angularZ = Math.max(-1.5, Math.min(1.5, yaw));
    try {
      await fetch("http://localhost:8310/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "ros2.publish_twist",
          params: { linear: { x: linearX, y: 0, z: 0 }, angular: { x: 0, y: 0, z: angularZ }, target: { x: x, z: z } }
        })
      });
    } catch (e) {}
  }

  window.addEventListener("pointerdown", function (ev) {
    if (!enabled || !window.THREE || !activeCam || !marker || ev.target.tagName !== "CANVAS") return;
    const rect = document.body.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, activeCam);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) {
      marker.position.set(hit.x, 0.05, hit.z);
      marker.visible = true;
      pathLine.geometry.setFromPoints(Array.of(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(hit.x, 0.05, hit.z)));
      pathLine.visible = true;
      publishTwist(Number(hit.x.toFixed(2)), Number(hit.z.toFixed(2)));
    }
  });

  function attachBtn() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v201-wp")) return;
    const btn = document.createElement("button");
    btn.id = "astra-v201-wp";
    btn.textContent = "WAYPOINT: OFF";
    btn.style.cssText = "background:#102820;color:#00ff99;border:1px solid #00ff99;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";
    btn.onclick = function () {
      enabled = !enabled;
      btn.textContent = enabled ? "WAYPOINT: ON" : "WAYPOINT: OFF";
      btn.style.background = enabled ? "#00ff99" : "#102820";
      btn.style.color = enabled ? "#06120e" : "#00ff99";
    };
    bar.appendChild(btn);
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene, camera) {
      activeCam = camera;
      ensureVisuals(scene);
    });
  }

  setInterval(attachBtn, 800);
})();
