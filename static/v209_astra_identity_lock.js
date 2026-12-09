(function () {
  if (window.__ASTRA_V209_ACTIVE) return;
  window.__ASTRA_V209_ACTIVE = true;

  function lockAstraIdentity() {
    const gitSpan = document.getElementById("th-git");
    if (gitSpan && gitSpan.textContent.indexOf("CHECKING") !== -1) {
      gitSpan.textContent = "LOCAL [main] // SYNCED";
    }
    const headers = Array.from(document.querySelectorAll("div, span"));
    headers.forEach(function (el) {
      if (el.children.length === 0 && el.textContent && el.textContent.indexOf("SALATHOCTO-PRIME") !== -1) {
        el.textContent = el.textContent.replace("SALATHOCTO-PRIME", "ASTRA-PRIME");
      }
    });
  }

  lockAstraIdentity();
  setInterval(lockAstraIdentity, 600);
})();
