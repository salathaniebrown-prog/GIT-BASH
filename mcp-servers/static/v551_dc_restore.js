// --- ASTRA v551 DC HALL AUTO-RESTORE & DOCK LAYOUT FIX ---
(function () {
  if (window.__V551_RESTORE__) return;
  window.__V551_RESTORE__ = true;

  function fixLayoutAndDC() {
    const bar = document.getElementById('v546-bar');
    if (bar) {
      bar.style.bottom = '118px';
      bar.style.zIndex = '10002';
    }
    if (!window.__V551_DC_TRIGGERED__) {
      const dcBtn = Array.from(document.querySelectorAll('button')).find(
        b => (b.textContent || '').includes('DC HALL: OFF')
      );
      if (dcBtn) {
        window.__V551_DC_TRIGGERED__ = true;
        dcBtn.click();
      }
    }
  }

  setInterval(fixLayoutAndDC, 600);
  setTimeout(fixLayoutAndDC, 300);
})();
