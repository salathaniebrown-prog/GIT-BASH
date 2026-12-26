(function () {
  if (window.__v997TopNavLoaded) return;
  window.__v997TopNavLoaded = true;
  const PORTS = [
    ["3001", "ADMIN"], ["8321", "3D-FLOOR"], ["8325", "HYPERMESH"],
    ["8415", "EARTH"], ["8420", "LGTM-HEAL"], ["8425", "FABRIC"],
    ["8430", "AI-DCIM"], ["8435", "HYPERVISOR"]
  ];
  const bar = document.createElement("div");
  bar.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:100000;background:rgba(2,6,23,.95);border-bottom:1px solid #38bdf8;padding:4px 8px;display:flex;flex-wrap:wrap;gap:5px;align-items:center;font:700 10px monospace";
  const cur = String(location.port || "");
  bar.innerHTML = '<span style="color:#22c55e;margin-right:4px">ASTRA MESH:</span>' + PORTS.map(([p, lbl]) => {
    const active = cur === p;
    const bg = active ? "#38bdf8" : "#0f172a";
    const fg = active ? "#020617" : "#e2e8f0";
    return `<a href="http://localhost:${p}/" style="text-decoration:none;background:${bg};color:${fg};border:1px solid #38bdf8;border-radius:3px;padding:2px 6px">[${lbl} :${p}]</a>`;
  }).join("");
  const mount = () => {
    if (!document.body) return;
    document.body.style.paddingTop = "30px";
    document.body.appendChild(bar);
  };
  document.addEventListener("DOMContentLoaded", mount);
  mount();
})();
