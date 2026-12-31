(function () {
  if (window.__V588_RESET__) return;
  window.__V588_RESET__ = true;

  function attachResetBtn() {
    const badge = document.getElementById('v587-night-badge');
    if (!badge || document.getElementById('v588-reset-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v588-reset-btn';
    btn.textContent = 'MORNING RESET';
    btn.style.cssText = 'background:#003344;color:#7ef9ff;border:1px solid #7ef9ff;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:10px;cursor:pointer;';

    btn.onclick = function () {
      btn.textContent = 'RESETTING...';
      fetch('http://localhost:8335/api/v588/morning_reset', { method: 'POST' })
        .then(function (r) { return r.json(); })
        .then(function () {
          btn.textContent = 'RESET OK';
          setTimeout(function () { btn.textContent = 'MORNING RESET'; }, 2000);
        })
        .catch(function () {
          btn.textContent = 'RETRY RESET';
        });
    };

    badge.appendChild(btn);
  }

  setTimeout(attachResetBtn, 900);
})();
