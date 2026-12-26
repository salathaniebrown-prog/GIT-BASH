// --- ASTRA v655 ONE-TAP VIEW: 3D HALL ONLY / GLOBE + HALL TOGGLE ---
(function () {
  if (window.__V655_HALL_TOGGLE__) return;
  window.__V655_HALL_TOGGLE__ = true;

  var hallOnly = false;
  window.__ASTRA_HALL_ONLY__ = false;

  function applyViewMode(btn) {
    window.__ASTRA_HALL_ONLY__ = hallOnly;
    if (btn) {
      btn.textContent = hallOnly ? 'VIEW: 3D HALL ONLY' : 'VIEW: GLOBE + HALL';
      btn.style.borderColor = hallOnly ? '#00f5d4' : '#ffbe0b';
      btn.style.color = hallOnly ? '#00f5d4' : '#ffbe0b';
    }

    // Automatically toggle GLOBE / HUD clutter if present
    var globeBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
      var t = (b.textContent || '').toUpperCase();
      return t.indexOf('GLOBE:') === 0 && b.id !== 'v655-view-btn';
    });
    if (globeBtn) {
      var gTxt = (globeBtn.textContent || '').toUpperCase();
      if (hallOnly && gTxt.indexOf('OFF') === -1) {
        globeBtn.click();
      } else if (!hallOnly && gTxt.indexOf('OFF') !== -1) {
        globeBtn.click();
      }
    }

    // Ensure DC HALL is forced ON when entering 3D HALL ONLY mode
    if (hallOnly) {
      var dcOffBtn = Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL: OFF') !== -1;
      });
      if (dcOffBtn) dcOffBtn.click();
    }
  }

  function injectToggleBtn() {
    if (document.getElementById('v655-view-btn')) return;
    var anchor = document.getElementById('v654-bt-btn') ||
      Array.from(document.querySelectorAll('button')).find(function (b) {
        return (b.textContent || '').toUpperCase().indexOf('DC HALL') !== -1;
      });
    if (!anchor || !anchor.parentElement) return;

    var btn = document.createElement('button');
    btn.id = 'v655-view-btn';
    btn.textContent = 'VIEW: GLOBE + HALL';
    btn.style.cssText = anchor.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';

    btn.onclick = function () {
      hallOnly = !hallOnly;
      applyViewMode(btn);
    };

    anchor.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectToggleBtn, 700);
  setTimeout(injectToggleBtn, 250);
})();
