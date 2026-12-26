(function () {
  if (window.__v795QuadBadgeLoaded) return;
  window.__v795QuadBadgeLoaded = true;
  const b = document.createElement("div");
  b.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:99999;background:rgba(6,18,28,.94);border:1px solid #00f0ff;color:#7ef9ff;font:600 11px monospace;padding:5px 9px;border-radius:4px;display:flex;align-items:center;gap:6px";
  b.innerHTML = '<span>4/4 WORKFLOWS</span><a href="http://127.0.0" style="text-decoration:none;background:#22c55e;color:#020617;font-weight:700;padding:2px 7px;border-radius:3px">[ADMIN :3001]</a><a href="http://127.0.0" style="text-decoration:none;background:#38bdf8;color:#020617;font-weight:700;padding:2px 7px;border-radius:3px">[EARTH :8415]</a>';
  const m = () => { if (document.body) document.body.appendChild(b); };
  document.addEventListener("DOMContentLoaded", m); m();
})();
