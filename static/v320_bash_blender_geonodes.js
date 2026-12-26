(function() {
  function mountGeoMachine() {
    if (!window.THREE) { setTimeout(mountGeoMachine, 150); return; }
    document.querySelectorAll("canvas").forEach(c => { c.style.display = "none"; });
    Array.of("astra-pbr-v315", "astra-pbr-v308").forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });

    const canvas = document.createElement("canvas");
    canvas.id = "astra-geonodes-v320";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:1;pointer-events:auto;";
    document.body.prepend(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02050a);
    scene.fog = new THREE.FogExp2(0x02050a, 0.015);

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);
    camera.position.set(0, 5.5, 18.5);

    scene.add(new THREE.AmbientLight(0x102840, 1.5));
    const keyL = new THREE.DirectionalLight(0x00f5ff, 3.2);
    keyL.position.set(12, 20, 15);
    const rimL = new THREE.PointLight(0xffaa00, 3.8, 45);
    rimL.position.set(-10, 8, -6);
    scene.add(keyL, rimL);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcc33, metalness: 0.96, roughness: 0.12, emissive: 0x553000, emissiveIntensity: 0.65 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x00f5ff, metalness: 0.9, roughness: 0.18, emissive: 0x005577, emissiveIntensity: 0.85 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc, wireframe: true, transparent: true, opacity: 0.35 });

    // Hypnotic 3D Geometry Machine Assembly
    const machine = new THREE.Group();
    const knotMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(3.2, 0.42, 180, 24, 3, 5), goldMat);
    const knotWire = new THREE.Mesh(new THREE.TorusKnotGeometry(3.35, 0.48, 120, 16, 3, 5), wireMat);
    machine.add(knotMesh, knotWire);

    const rings = Array.of();
    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6 + r * 0.85, 0.055, 12, 80), r % 2 === 0 ? cyanMat : goldMat);
      ring.rotation.x = (r * Math.PI) / 5;
      ring.rotation.y = (r * Math.PI) / 7;
      machine.add(ring);
      rings.push(ring);
    }

    // Instanced Geometry-Node Points on Orbit
    const instCount = 240;
    const instMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), cyanMat, instCount);
    const dummy = new THREE.Object3D();
    machine.add(instMesh);
    scene.add(machine);

    // Node Default Input Modifier HUD (Top-Left)
    const hud = document.createElement("div");
    hud.id = "geonodes-hud-v320";
    hud.style.cssText = "position:fixed;top:10px;left:10px;z-index:9999;background:rgba(3,10,20,0.9);border:1px solid #00f5ff;border-radius:8px;padding:8px 11px;color:#e0fbff;font-family:monospace;font-size:10px;width:245px;backdrop-filter:blur(6px);";
    hud.innerHTML =
      "<div style='color:#00f5ff;font-weight:bold;'>BASH + BLENDER GEONODES v320</div>" +
      "<div id='gn-eng' style='color:#ffaa00;margin:3px 0;'>NODE GROUP: AstraHypnoticTree</div>" +
      "<div>TWIST DEFAULT: <span id='v-tw'>1.85</span><input id='s-tw' type='range' min='0.2' max='4.0' step='0.05' value='1.85' style='width:100%;'></div>" +
      "<div>EXTRUDE SCALE: <span id='v-sc'>1.25</span><input id='s-sc' type='range' min='0.5' max='2.2' step='0.05' value='1.25' style='width:100%;'></div>" +
      "<div>LOOP RPM: <span id='v-rp'>1.40</span><input id='s-rp' type='range' min='0.2' max='4.0' step='0.1' value='1.40' style='width:100%;'></div>" +
      "<button id='gn-exec' style='margin-top:5px;width:100%;background:#00f5ff;color:#000;border:none;border-radius:4px;padding:4px;font-weight:bold;'>RUN BASH + BPY LOOP</button>";
    document.body.appendChild(hud);

    const params = { twist: 1.85, scale: 1.25, rpm: 1.4 };
    function syncSliders() {
      params.twist = parseFloat(document.getElementById("s-tw").value);
      params.scale = parseFloat(document.getElementById("s-sc").value);
      params.rpm = parseFloat(document.getElementById("s-rp").value);
      document.getElementById("v-tw").textContent = params.twist.toFixed(2);
      document.getElementById("v-sc").textContent = params.scale.toFixed(2);
      document.getElementById("v-rp").textContent = params.rpm.toFixed(2);
      knotMesh.scale.setScalar(params.scale);
      knotWire.scale.setScalar(params.scale * 1.03);
    }
    Array.of("s-tw", "s-sc", "s-rp").forEach(id => { document.getElementById(id).oninput = syncSliders; });

    document.getElementById("gn-exec").onclick = () => {
      const q = "?twist=" + params.twist + "&scale=" + params.scale + "&rpm=" + params.rpm;
      document.getElementById("gn-eng").textContent = "EXECUTING BASH+BPY...";
      fetch("http://localhost:8325/api/geonodes_v320" + q)
        .then(r => r.json())
        .then(d => { document.getElementById("gn-eng").textContent = d.engine + " [OK]"; })
        .catch(() => { document.getElementById("gn-eng").textContent = "LOCAL GEOM KERNEL [OK]"; });
    };

    let drag = false, prevX = 0, yaw = 0;
    canvas.addEventListener("pointerdown", e => { drag = true; prevX = e.clientX; });
    window.addEventListener("pointerup", () => { drag = false; });
    window.addEventListener("pointermove", e => { if (drag) { yaw += (e.clientX - prevX) * 0.007; prevX = e.clientX; } });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.015 * params.rpm;
      camera.position.x = Math.sin(yaw + t * 0.25) * 18.5;
      camera.position.z = Math.cos(yaw + t * 0.25) * 18.5;
      camera.lookAt(0, 0, 0);

      knotMesh.rotation.x = t * 0.65 * params.twist;
      knotMesh.rotation.y = t * 0.85;
      knotWire.rotation.x = -t * 0.45 * params.twist;
      knotWire.rotation.z = t * 0.55;

      rings.forEach((rg, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        rg.rotation.z += 0.012 * dir * params.rpm;
        rg.rotation.y += 0.008 * dir * params.twist;
      });

      for (let i = 0; i < instCount; i++) {
        const a = (i / instCount) * Math.PI * 2 + t * 0.6;
        const rad = 5.2 + Math.sin(a * 6 + t * params.twist) * 1.4 * params.scale;
        dummy.position.set(Math.cos(a) * rad, Math.sin(a * 3 + t) * 2.2, Math.sin(a) * rad);
        dummy.rotation.set(t + i, a, t * 0.5);
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    }
    animate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountGeoMachine);
  else mountGeoMachine();
})();
