(function(){
  const presets = Array.of(
    { name: "OLED: TRUE BLACK", color: "#00f0ff", filter: "contrast(1.28) saturate(1.38) brightness(1.06) drop-shadow(0 0 12px rgba(0,240,255,0.22))" },
    { name: "OLED: HYPER VIVID", color: "#00ff88", filter: "contrast(1.42) saturate(1.62) brightness(1.12) drop-shadow(0 0 18px rgba(0,255,170,0.35))" },
    { name: "OLED: CYBER CYAN", color: "#00e5ff", filter: "contrast(1.35) saturate(1.50) hue-rotate(0deg) drop-shadow(0 0 16px rgba(0,229,255,0.40))" },
    { name: "OLED: MATRIX EMERALD", color: "#00ff66", filter: "contrast(1.38) saturate(1.55) hue-rotate(285deg) drop-shadow(0 0 16px rgba(0,255,102,0.40))" },
    { name: "OLED: SOLAR AMBER", color: "#ffaa00", filter: "contrast(1.38) saturate(1.60) hue-rotate(195deg) drop-shadow(0 0 16px rgba(255,170,0,0.40))" }
  );
  let idx = 0;

  const style = document.createElement("style");
  style.id = "astra-oled-engine";
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.style.cssText = "position:fixed;bottom:12px;right:12px;z-index:99999;background:#000000;border-radius:5px;padding:5px 10px;font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;";

  function applyPreset(i){
    const p = presets[i];
    style.textContent = `
      html, body { background: #000000 !important; color: ${p.color} !important; }
      canvas { background: transparent !important; filter: ${p.filter}; transition: filter 0.25s ease; }
      .panel, .card, .hud-box, #elite-guard-hud-badge {
        background: rgba(0, 0, 0, 0.94) !important;
        border-color: ${p.color} !important;
        box-shadow: 0 0 16px ${p.color}44, inset 0 0 8px ${p.color}22 !important;
      }
    `;
    btn.textContent = p.name;
    btn.style.color = p.color;
    btn.style.border = "1px solid " + p.color;
    btn.style.boxShadow = "0 0 12px " + p.color + "66";
  }

  btn.onclick = () => { idx = (idx + 1) % presets.length; applyPreset(idx); };
  applyPreset(0);
  document.body.appendChild(btn);
})();