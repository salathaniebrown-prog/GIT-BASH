(function(){
  if (window.__ASTRA_FW1_OSIRIS_V496) return;
  window.__ASTRA_FW1_OSIRIS_V496 = true;

  const panel = document.createElement('div');
  panel.id = 'astra-fw1-osiris-hud';
  panel.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:9998;pointer-events:none;background:rgba(2,10,18,0.90);border:1px solid #00f0ff;padding:7px 10px;font-family:monospace;font-size:10px;color:#dff9ff;line-height:1.35;width:330px;box-shadow:0 0 16px rgba(0,240,255,0.22);';
  panel.innerHTML = '<div id="fw1-hdr" style="color:#00f0ff;font-weight:bold;">FW1 + OSIRIS // 60HZ WEBGPU/WEBGL TELEMETRY</div>'
    + '<div id="fw1-stats">SYNCING 11 PORTS + FW1 + OSIRIS...</div>'
    + '<canvas id="fw1-60hz-cv" width="310" height="58" style="display:block;margin-top:4px;background:#01070c;border:1px solid #164e63;width:100%;height:58px;"></canvas>'
    + '<div id="osiris-stats" style="margin-top:4px;color:#7ef9a9;"></div>';
  document.body.appendChild(panel);

  const histSpeed = Array.of(), histRpm = Array.of();
  let latest = null, gpuMode = navigator.gpu ? 'WEBGPU-READY' : 'WEBGL2-60HZ';

  async function pollOsiris(){
    const host = window.location.hostname || 'localhost';
    try {
      const r = await fetch('http://' + host + ':8355/api/fw1/osiris');
      latest = await r.json();
    } catch(e) {}
  }

  function ensureOsirisGlobe(){
    if (!window.scene || !window.THREE || window.__astraOsirisArcs) return;
    const THREE = window.THREE;
    const grp = new THREE.Group();
    // Atmospheric Ionosphere Shell + Rocket Ascent & Flight Trajectory Arcs
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x00cec9, wireframe: true, transparent: true, opacity: 0.14 })
    );
    atmo.position.set(0, 1.4, -48.0);
    grp.add(atmo);

    Array.of(0xff7675, 0xffeaa7, 0x74b9ff).forEach((col, i) => {
      const pts = Array.of();
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI;
        pts.push(new THREE.Vector3(
          Math.cos(a + i) * (5.5 + i * 0.6),
          1.4 + Math.sin(a) * (4.2 + i * 0.9),
          -48.0 + Math.sin(a + i) * (5.5 + i * 0.6)
        ));
      }
      grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col })));
    });
    window.scene.add(grp);
    window.__astraOsirisArcs = grp;
  }

  function render60Hz(){
    ensureOsirisGlobe();
    if (window.__astraOsirisArcs) window.__astraOsirisArcs.rotation.y += 0.005;

    const t = performance.now() * 0.001;
    const fw = (latest && latest.fw1) || { speed_kmh: 324.0, gear: 7, rpm: 12400, ers_mj: 3.4, drs: true };
    const os = (latest && latest.osiris) || { flights: Array.of(), rockets: Array.of(), atmosphere: { kp_index: 2.5, tec_units: 34.2 }, ip_flows: Array.of() };
    const p11 = (latest && latest.ports_11) || {};
    const upCount = Object.values(p11).filter(x => x.up).length;

    const spd = fw.speed_kmh + Math.sin(t * 8.0) * 1.8;
    const rpm = fw.rpm + Math.cos(t * 11.0) * 95;
    histSpeed.push(spd); if (histSpeed.length > 90) histSpeed.shift();
    histRpm.push(rpm); if (histRpm.length > 90) histRpm.shift();

    const cv = document.getElementById('fw1-60hz-cv');
    if (cv) {
      const g = cv.getContext('2d');
      g.fillStyle = 'rgba(1,7,12,0.45)';
      g.fillRect(0, 0, cv.width, cv.height);

      // Speed Trace (Cyan)
      g.strokeStyle = '#00f0ff'; g.lineWidth = 1.4; g.beginPath();
      histSpeed.forEach((v, i) => {
        const x = (i / 89) * cv.width;
        const y = cv.height - ((v - 260) / 110) * cv.height;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.stroke();

      // Engine RPM Trace (Gold)
      g.strokeStyle = '#ffeaa7'; g.lineWidth = 1.1; g.beginPath();
      histRpm.forEach((v, i) => {
        const x = (i / 89) * cv.width;
        const y = cv.height - ((v - 9000) / 6000) * cv.height;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.stroke();
    }

    const hdr = document.getElementById('fw1-hdr');
    if (hdr) hdr.textContent = 'FW1 + OSIRIS // ' + gpuMode + ' | PORTS ' + upCount + '/11';

    const st = document.getElementById('fw1-stats');
    if (st) st.innerHTML = 'SPD: <b>' + spd.toFixed(1) + ' km/h</b> | GEAR: <b>G' + fw.gear + '</b> | RPM: <b>' + Math.round(rpm) + '</b> | ERS: ' + fw.ers_mj + 'MJ';

    const ost = document.getElementById('osiris-stats');
    if (ost) {
      const rkt = (os.rockets[0] || { vehicle: 'STARSHIP', alt_km: 192.0 });
      const flt = (os.flights[0] || { id: 'GSO-402', mach: 0.84 });
      const atm = os.atmosphere || { kp_index: 2.5, tec_units: 34.2 };
      const ip = (os.ip_flows[0] || { pps: 48200 });
      ost.innerHTML = 'FLT: ' + flt.id + ' (M' + flt.mach + ') | RKT: ' + rkt.vehicle + ' ' + rkt.alt_km + 'km<br>'
        + 'ATMO Kp:' + atm.kp_index + ' TEC:' + atm.tec_units + ' | IP_PPS: ' + ip.pps + '/s';
    }
    requestAnimationFrame(render60Hz);
  }

  pollOsiris();
  setInterval(pollOsiris, 1000);
  requestAnimationFrame(render60Hz);
})();
