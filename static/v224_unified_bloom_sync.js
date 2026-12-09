(function(){
  if (window.ASTRA_V224_SYNC) return;
  window.ASTRA_V224_SYNC = true;
  var maxBloom = true;

  function applyGlow() {
    var cvs = document.querySelectorAll("canvas");
    for (var i = 1; i < cvs.length; i++) {
      cvs.item(i).style.zIndex = "60";
      cvs.item(i).style.pointerEvents = "none";
      cvs.item(i).style.filter = maxBloom
        ? "drop-shadow(0 0 10px rgba(0, 245, 212, 0.65)) drop-shadow(0 0 22px rgba(56, 189, 248, 0.45)) contrast(1.18) saturate(1.35)"
        : "none";
    }
  }

  function injectToggle() {
    var sonarBtn = document.getElementById("v214-sonar-btn");
    var host = (sonarBtn && sonarBtn.parentElement) || document.querySelector("header") || document.body;
    if (document.getElementById("v224-bloom-btn")) return;
    var btn = document.createElement("button");
    btn.id = "v224-bloom-btn";
    btn.textContent = "BLOOM: MAX";
    btn.style.cssText = "background:#09151e;color:#fbbf24;border:1px solid #fbbf24;padding:3px 7px;font:600 10px monospace;border-radius:4px;margin-left:4px;cursor:pointer;";
    btn.onclick = function() {
      maxBloom = !maxBloom;
      btn.textContent = maxBloom ? "BLOOM: MAX" : "BLOOM: STD";
      btn.style.color = maxBloom ? "#fbbf24" : "#94a3b8";
      btn.style.borderColor = maxBloom ? "#fbbf24" : "#475569";
      applyGlow();
    };
    host.appendChild(btn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectToggle);
  } else {
    injectToggle();
  }
  setInterval(applyGlow, 800);
  applyGlow();
})();
