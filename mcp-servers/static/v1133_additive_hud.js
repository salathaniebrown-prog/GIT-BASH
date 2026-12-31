(function addEdgeCryptoBadge() {
  if (document.getElementById("v1133-edge-pill")) return;
  const bar = document.createElement("div");
  bar.id = "v1133-edge-pill";
  bar.style.cssText = "position:fixed;bottom:48px;right:10px;z-index:9999;background:rgba(6,15,28,0.92);border:1px solid #00f5d4;border-radius:6px;padding:6px 10px;font-family:monospace;font-size:11px;color:#00f5d4;display:flex;gap:8px;";
  bar.innerHTML = '<a href="http://localhost:8325" target="_blank" style="color:#00f5d4;text-decoration:none;font-weight:bold">[:8325 CRYPTO LAB]</a><span>|</span><a href="http://localhost:8366" target="_blank" style="color:#00bbf9;text-decoration:none;font-weight:bold">[:8366 EDGE-CLOUD MESH]</a>';
  document.body.appendChild(bar);
})();
