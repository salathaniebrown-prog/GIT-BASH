// --- ASTRA v662 ONE-TAP CLEAN HALL OVERLAY MINIMIZER ---
(function () {
  if (window.__V662_CLEAN_HALL__) return;
  window.__V662_CLEAN_HALL__ = true;

  var clean = false;
  window.__ASTRA_CLEAN_HALL__ = false;

  function injectCleanBtn() {
    if (document.getElementById('v662-clean-btn')) return;
    var anchor = document.getElementById('v661-oq-run-btn') || document.getElementById('v661-dual-usda-btn');
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v662-clean-btn';
    btn.textContent = 'CLEAN HALL: OFF';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ff70a6';
    btn.style.color = '#ff70a6';

    btn.onclick = function () {
      clean = !clean;
      window.__ASTRA_CLEAN_HALL__ = clean;
      btn.textContent = clean ? 'CLEAN HALL: ON' : 'CLEAN HALL: OFF';
      btn.style.borderColor = clean ? '#00f5d4' : '#ff70a6';
      btn.style.color = clean ? '#00f5d4' : '#ff70a6';
      var hud = document.getElementById('hud-zen-btn') || Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').indexOf('HUD ZEN:') === 0;
      });
      if (hud) hud.click();
    };
    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectCleanBtn, 700);
  setTimeout(injectCleanBtn, 300);
})();
