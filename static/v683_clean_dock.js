(() => {
  if (window.__v683DockMounted) return;
  window.__v683DockMounted = true;

  setTimeout(() => {
    const pill = document.getElementById("v665-discovery-pill");
    const vaultBar = document.getElementById("v670-crypto-vault-bar");
    if (pill) {
      Object.assign(pill.style, { top: "36px", right: "auto", left: "50%", transform: "translateX(-50%)", fontSize: "10px", padding: "3px 8px" });
    }
    if (vaultBar) {
      Object.assign(vaultBar.style, { bottom: "auto", top: "58px", left: "50%", transform: "translateX(-50%)", fontSize: "10px", padding: "3px 8px" });
    }
  }, 1400);
})();
