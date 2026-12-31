(function(){
  const box = document.getElementById("moe-router-console");
  if (!box) return;

  const row = document.createElement("div");
  row.style.cssText = "display:flex;gap:4px;margin-top:5px;";
  const presets = Array.of(
    { label: "TOP-DOWN", tilt: 0, scale: 1.0, rot: 0 },
    { label: "ISOMETRIC", tilt: 34, scale: 1.15, rot: 25 },
    { label: "ORBITAL", tilt: 18, scale: 1.28, rot: 60 }
  );

  presets.forEach(p => {
    const b = document.createElement("button");
    b.textContent = p.label;
    b.style.cssText = "flex:1;background:#04121c;color:#00e5ff;border:1px solid #0088aa;border-radius:3px;padding:2px 4px;font-family:monospace;font-size:9px;cursor:pointer;";
    b.onclick = () => {
      const layers = Array.of(document.getElementById("center-conical-vortex"), document.getElementById("celestial-optical-layer"));
      layers.forEach(el => {
        if (el) {
          el.style.transformOrigin = "50% 48%";
          el.style.transition = "transform 0.45s ease";
          el.style.transform = `perspective(900px) rotateX(${p.tilt}deg) rotateZ(${p.rot}deg) scale(${p.scale})`;
        }
      });
    };
    row.appendChild(b);
  });
  box.appendChild(row);
})();