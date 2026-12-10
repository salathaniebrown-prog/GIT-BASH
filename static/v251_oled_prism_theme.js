(function(){
  const style = document.createElement("style");
  style.id = "astra-oled-engine";
  style.textContent = `
    html, body { background: #000000 !important; color: #e6ffff !important; }
    canvas {
      background: #000000 !important;
      filter: contrast(1.28) saturate(1.38) brightness(1.06) drop-shadow(0 0 12px rgba(0, 240, 255, 0.22));
      transition: filter 0.25s ease;
    }
    body.oled-vivid canvas {
      filter: contrast(1.42) saturate(1.62) brightness(1.12) drop-shadow(0 0 18px rgba(0, 255, 170, 0.35));
    }
    .panel, .card, .hud-box, #elite-guard-hud-badge {
      background: rgba(0, 0, 0, 0.94) !important;
      border-color: #00f0ff !important;
      box-shadow: 0 0 16px rgba(0, 240, 255, 0.28), inset 0 0 8px rgba(0, 240, 255, 0.12) !important;
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.textContent = "OLED: TRUE BLACK";
  btn.style.cssText = "position:fixed;bottom:12px;right:12px;z-index:99999;background:#000000;color:#00f0ff;border:1px solid #00f0ff;border-radius:5px;padding:5px 10px;font-family:monospace;font-size:11px;font-weight:bold;box-shadow:0 0 12px rgba(0,240,255,0.4);cursor:pointer;";
  btn.onclick = () => {
    const vivid = document.body.classList.toggle("oled-vivid");
    btn.textContent = vivid ? "OLED: HYPER VIVID" : "OLED: TRUE BLACK";
    btn.style.color = vivid ? "#00ff88" : "#00f0ff";
    btn.style.borderColor = vivid ? "#00ff88" : "#00f0ff";
  };
  document.body.appendChild(btn);
})();