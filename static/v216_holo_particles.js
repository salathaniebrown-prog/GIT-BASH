(function(){
  if (window.ASTRA_V216_ACTIVE) return;
  window.ASTRA_V216_ACTIVE = true;
  var pts = null, mat = null, dynLight = null;
  var COUNT = 1800;

  function readTelemetry() {
    var txt = document.body ? document.body.innerText : "";
    var sw = txt.match(/(\d+(?:\.\d+)?)\s*km\/s/i);
    var pkt = txt.match(/(\d+(?:\.\d+)?)\s*pkt\/s/i);
    var md = txt.match(/MD:(\d+(?:\.\d+)?)/i);
    return {
      solar: sw ? parseFloat(sw.at(1)) : 440,
      throughput: pkt ? parseFloat(pkt.at(1)) : 12,
      anomaly: md ? parseFloat(md.at(1)) : Number(window.ASTRA_ANOMALY_SCORE || 0)
    };
  }

  function initParticles() {
    var scene = window.ASTRA_SCENE || (window.ASTRA_SCENE_HOOKS && window.ASTRA_SCENE_HOOKS.scene);
    if (!scene || !window.THREE) return false;

    var pos = new Float32Array(COUNT * 3);
    var col = new Float32Array(COUNT * 3);
    var c1 = new THREE.Color(0x00f5d4);
    var c2 = new THREE.Color(0x38bdf8);

    for (var i = 0; i < COUNT; i++) {
      var r = 1.6 + Math.random() * 3.4;
      var theta = Math.random() * Math.PI * 2;
      var y = (Math.random() - 0.5) * 1.1 * (1.0 / (r * 0.45));
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r;

      var mixC = c1.clone().lerp(c2, Math.random());
      col[i * 3] = mixC.r;
      col[i * 3 + 1] = mixC.g;
      col[i * 3 + 2] = mixC.b;
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));

    mat = new THREE.PointsMaterial({
      size: 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    pts = new THREE.Points(geo, mat);
    pts.name = "ASTRA_V216_PARTICLES";
    scene.add(pts);

    dynLight = new THREE.PointLight(0x38bdf8, 2.2, 18);
    dynLight.position.set(0, 2.2, 0);
    scene.add(dynLight);
    return true;
  }

  var lastSample = 0;
  var telem = { solar: 440, throughput: 12, anomaly: 0 };

  function tick(ts) {
    requestAnimationFrame(tick);
    if (!pts && !initParticles()) return;
    if (ts - lastSample > 1500) {
      telem = readTelemetry();
      lastSample = ts;
    }
    var speed = 0.00025 + Math.min(0.0015, (telem.solar / 1000) * 0.0006 + (telem.throughput / 500) * 0.0005);
    pts.rotation.y += speed * 16.0;
    pts.rotation.z = Math.sin(ts * 0.0003) * 0.08;

    var alertRatio = Math.min(1, telem.anomaly / 5.0);
    if (dynLight) {
      dynLight.color.setHSL(0.54 - alertRatio * 0.52, 0.95, 0.55);
      dynLight.intensity = 1.8 + Math.sin(ts * 0.004) * 0.4 + alertRatio * 1.5;
    }
    if (mat) {
      mat.size = 0.028 + alertRatio * 0.018;
    }
  }

  requestAnimationFrame(tick);
})();
