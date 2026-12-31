(function(){
  if (window.ASTRA_V214_ACTIVE) return;
  window.ASTRA_V214_ACTIVE = true;
  var enabled = true;
  var ghosts = Array.of();
  var rings = Array.of();
  var grp = null;

  function init3D() {
    var scene = window.ASTRA_SCENE || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.scene);
    if (!scene || !window.THREE) return false;
    grp = new THREE.Group();
    grp.name = "ASTRA_V214_SONAR";
    for (var i = 0; i < 5; i++) {
      var gGeo = new THREE.ConeGeometry(0.18 + i * 0.04, 0.42, 6);
      gGeo.rotateX(Math.PI / 2);
      var gMat = new THREE.MeshBasicMaterial({
        color: 0x00f5d4,
        wireframe: true,
        transparent: true,
        opacity: Math.max(0.12, 0.55 - i * 0.09)
      });
      var m = new THREE.Mesh(gGeo, gMat);
      grp.add(m);
      ghosts.push(m);
    }
    for (var r = 0; r < 3; r++) {
      var rGeo = new THREE.RingGeometry(0.3, 0.36, 32);
      rGeo.rotateX(-Math.PI / 2);
      var rMat = new THREE.MeshBasicMaterial({
        color: 0x00bbf9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      });
      var rm = new THREE.Mesh(rGeo, rMat);
      rm.userData = { phase: r * 0.33 };
      grp.add(rm);
      rings.push(rm);
    }
    scene.add(grp);
    return true;
  }

  function injectHUD() {
    var bar = document.querySelector("#astra-hud-controls, .hud-bar, header") || document.body;
    var btn = document.createElement("button");
    btn.id = "v214-sonar-btn";
    btn.textContent = "SONAR: ON";
    btn.style.cssText = "background:#09151e;color:#00f5d4;border:1px solid #00f5d4;padding:3px 7px;font:600 10px monospace;border-radius:4px;margin-left:4px;cursor:pointer;";
    btn.onclick = function() {
      enabled = !enabled;
      btn.textContent = enabled ? "SONAR: ON" : "SONAR: OFF";
      btn.style.color = enabled ? "#00f5d4" : "#64748b";
      if (grp) grp.visible = enabled;
    };
    bar.appendChild(btn);
  }

  function tick(t) {
    requestAnimationFrame(tick);
    if (!grp && !init3D()) return;
    if (!enabled) return;
    var vel = window.ASTRA_LAST_TWIST || { lx: 0.25, az: 0.15 };
    var anom = Number(window.ASTRA_ANOMALY_SCORE || 0);
    var alertCol = anom > 0.75 ? 0xff2a6d : 0x00f5d4;
    var px = 0, py = 0.15, pz = 0, yaw = 0;
    for (var i = 0; i < ghosts.length; i++) {
      var dt = (i + 1) * 0.45;
      yaw += (vel.az || 0) * 0.45;
      px += Math.sin(yaw) * (vel.lx || 0.2) * 0.6;
      pz += Math.cos(yaw) * (vel.lx || 0.2) * 0.6;
      ghosts.item(i).position.set(px, py + Math.sin(t * 0.004 + i) * 0.03, pz);
      ghosts.item(i).rotation.y = yaw;
      ghosts.item(i).material.color.setHex(alertCol);
    }
    for (var r = 0; r < rings.length; r++) {
      var rm = rings.item(r);
      var p = ((t * 0.0006) + rm.userData.phase) % 1;
      var s = 1 + p * (4.5 + anom * 3.0);
      rm.scale.set(s, 1, s);
      rm.material.opacity = (1 - p) * 0.5;
      rm.material.color.setHex(alertCol);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectHUD);
  } else {
    injectHUD();
  }
  requestAnimationFrame(tick);
})();
