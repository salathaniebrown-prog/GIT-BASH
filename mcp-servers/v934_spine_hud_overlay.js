(function(){
  if(document.getElementById("v934-spine-hud")) return;
  const box = document.createElement("div");
  box.id = "v934-spine-hud";
  box.style.cssText = "position:fixed;bottom:10px;right:10px;z-index:9999;background:rgba(6,14,24,0.88);border:1px solid #00f0ff;color:#00f0ff;font:11px/1.4 monospace;padding:8px 10px;border-radius:6px;pointer-events:none;box-shadow:0 0 10px rgba(0,240,255,0.25);";
  box.innerText = "SPINE :8405 // SYNCING...";
  document.body.appendChild(box);

  async function poll(){
    try {
      const r = await fetch("http://localhost:8405/");
      const d = await r.json();
      const lines = Array.of(
        "NODE: " + (d.node || "UNKNOWN") + " (" + (d.v || "v933") + ")",
        "MERKLE: " + String(d.merkle || "").slice(0, 14) + "...",
        "HASH: " + (d.hash_rate || 0) + " | TS: " + (d.ts || "--:--")
      );
      box.innerText = lines.join("\n");
      box.style.borderColor = "#00ff9d";
      box.style.color = "#00ff9d";
    } catch(e) {
      box.innerText = "SPINE :8405 // OFFLINE";
      box.style.borderColor = "#ff4466";
      box.style.color = "#ff4466";
    }
  }
  poll();
  setInterval(poll, 5000);
})();
