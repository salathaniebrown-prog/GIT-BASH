(function () {
  if (window.__V1096_ORBITAL__) return;
  window.__V1096_ORBITAL__ = true;

  function mountOrbitalRow() {
    const dock = document.getElementById('v623-4pillar-dock') || document.body;
    if (document.getElementById('v1096-orbital-row')) return;

    const row = document.createElement('div');
    row.id = 'v1096-orbital-row';
    row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.35);font-family:monospace;font-size:10px;color:#00e5ff;';

    const info = document.createElement('span');
    info.textContent = 'v1096 ORBITAL OPTICAL LINK: ACQUIRING LEO LASER LOCK (GREENSBORO 36.07N)...';

    const btn = document.createElement('button');
    btn.textContent = 'SEAL ORBITAL MERKLE';
    btn.style.cssText = 'background:#002633;color:#00e5ff;border:1px solid #00e5ff;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;';

    function render(o) {
      if (!o) return;
      info.textContent = 'v1096 LEO LASER [' + o.leo_elevation_deg + '° | +' + o.link_margin_db + 'dB | ' + o.optical_downlink_gbps + ' Gbps] -> 3000-FIBER | MERKLE #' + o.v1094_joint_merkle;
    }

    btn.onclick = function () {
      btn.textContent = 'SEALING PASS...';
      fetch('http://localhost:8335/api/v1096/orbital_sync', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.orbital_relay_v1096) render(d.orbital_relay_v1096);
          btn.textContent = 'PASS SEALED (' + ((d.orbital_relay_v1096 || {}).relay_proof_sha || 'WAL').slice(0, 8) + ')';
          setTimeout(function () { btn.textContent = 'SEAL ORBITAL MERKLE'; }, 2500);
        })
        .catch(function () { btn.textContent = 'SEAL ORBITAL MERKLE'; });
    };

    row.appendChild(info);
    row.appendChild(btn);
    dock.appendChild(row);

    setInterval(function () {
      fetch('http://localhost:8335/')
        .then(function (r) { return r.json(); })
        .then(function (d) { if (d && d.orbital_relay_v1096) render(d.orbital_relay_v1096); })
        .catch(function () {});
    }, 2500);
  }

  setTimeout(mountOrbitalRow, 950);
})();
