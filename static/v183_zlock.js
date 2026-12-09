(function () {
  if (window.__ASTRA_V183_ACTIVE) return;
  window.__ASTRA_V183_ACTIVE = true;
  setInterval(function () {
    const hud = document.getElementById("astra-v171-cockpit");
    if (hud) {
      hud.style.zIndex = "99995";
      hud.style.top = "42px";
    }
  }, 400);
})();
