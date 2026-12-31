(function initSpaceOrbitalTelemetry(){
  if (!window.THREE || !window.scene) return;
  const old = window.scene.getObjectByName("ASTRA_SPACE_ORBITAL_NET");
  if (old) window.scene.remove(old);

  const grp = new THREE.Group();
  grp.name = "ASTRA_SPACE_ORBITAL_NET";
  grp.position.set(0, 4.2, -3.5);
  window.scene.add(grp);

  // Planetary Core + 3 Inclined Satellite Orbital Rings (LEO / MEO / Deep-Space Relay)
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x1e90ff, wireframe: true })
  );
  grp.add(planet);

  const sats = Array.of();
  const configs = Array.of(
    { r: 2.1, tilt: 0.35, speed: 0.022, color: 0x00f5d4 },
    { r: 2.9, tilt: -0.55, speed: 0.015, color: 0xffd166 },
    { r: 3.8, tilt: 0.85, speed: 0.009, color: 0xff3b6b }
  );

  configs.forEach((cfg, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(cfg.r - 0.02, cfg.r + 0.02, 64),
      new THREE.MeshBasicMaterial({ color: cfg.color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2 + cfg.tilt;
    grp.add(ring);

    const sat = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    grp.add(sat);
    sats.push({ mesh: sat, r: cfg.r, tilt: cfg.tilt, speed: cfg.speed, angle: idx * 2.1 });
  });

  function animateSpace(){
    requestAnimationFrame(animateSpace);
    planet.rotation.y += 0.004;
    sats.forEach((s) => {
      s.angle += s.speed;
      const x = Math.cos(s.angle) * s.r;
      const z = Math.sin(s.angle) * s.r;
      s.mesh.position.set(x, -z * Math.sin(s.tilt), z * Math.cos(s.tilt));
      s.mesh.rotation.y += 0.05;
    });
  }
  animateSpace();
})();
