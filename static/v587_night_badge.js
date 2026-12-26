(function () {
  if (window.__V587_BADGE__) return;
  window.__V587_BADGE__ = true;

  const badge = document.createElement('div');
  badge.id = 'v587-night-badge';
  badge.style.cssText = 'position:fixed;bottom:108px;left:50%;transform:translateX(-50%);width:min(95vw,700px);background:rgba(6,14,26,0.95);border:1px solid #7ef9ff;border-radius:6px;padding:5px 10px;font-family:monospace;font-size:10.5px;color:#b8f4ff;z-index:99999;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;';

  const lbl = document.createElement('span');
  lbl.textContent = 'NIGHT GUARD [WAKE-LOCK]: SYNCING OVERNIGHT SHIFT...';
  badge.appendChild(lbl);
  document.body.appendChild(badge);

  function updateBadge() {
    fetch('http://localhost:8335/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        lbl.textContent = 'NIGHT GUARD [WAKE-LOCK: ON] | SAMPLES: ' + (d.night_samples || 0) + ' | HEALED: ' + (d.night_healed || 0) + ' | MIN RAM: ' + (d.night_min_ram || d.free_mb) + ' MB | 06:00 SEAL: ' + (d.night_6am_seal || 'PENDING');
      })
      .catch(function () {
        lbl.textContent = 'NIGHT GUARD: WAITING FOR :8335 KERNEL TELEMETRY';
      });
  }

  updateBadge();
  setInterval(updateBadge, 5000);
})();
