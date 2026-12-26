// --- ASTRA v552 DEDUPLICATE v546 OVERLAY & KEEP :8330 LIVE ---
(function () {
  if (window.__V552_CLEAN__) return;
  window.__V552_CLEAN__ = true;

  function cleanHud() {
    const bar = document.getElementById('v546-bar');
    if (bar) bar.style.display = 'none';
  }

  setInterval(cleanHud, 500);
  setTimeout(cleanHud, 100);
})();
