(function initV1135Drawer() {
  if (document.getElementById("v1135-dock")) return;
  const dock = document.createElement("div");
  dock.id = "v1135-dock";
  dock.style.cssText = "position:fixed;top:44px;right:8px;z-index:9998;font-family:Calibri,monospace;font-size:11px;color:#e6f4ff;";
  const btn = document.createElement("button");
  btn.textContent = "EDGE :8366 [+]";
  btn.style.cssText = "background:#091526;color:#00f5d4;border:1px solid #00f5d4;border-radius:4px;padding:3px 8px;font-weight:bold;cursor:pointer;";
  const box = document.createElement("div");
  box.style.cssText = "display:none;margin-top:4px;width:250px;background:rgba(6,13,24,0.95);border:1px solid #183656;border-radius:6px;padding:8px;";
  box.innerHTML = '<div style="color:#00f5d4;font-weight:bold;margin-bottom:4px">HYBRID EDGE-CLOUD & CRYPTO</div>'
    + '<div style="margin-bottom:6px;color:#8ecae6">DC-ALPHA (512x H100) &#8596; AWS/GCP Burst</div>'
    + '<div style="display:flex;gap:6px">'
    + '<a href="http://localhost:8366" target="_blank" style="flex:1;text-align:center;background:#00f5d4;color:#03101c;padding:4px;border-radius:4px;text-decoration:none;font-weight:bold">Open :8366 Mesh</a>'
    + '<a href="http://localhost:8325" target="_blank" style="flex:1;text-align:center;background:#00bbf9;color:#03101c;padding:4px;border-radius:4px;text-decoration:none;font-weight:bold">Open :8325 Lab</a>'
    + '</div>';
  btn.onclick = () => {
    const open = box.style.display === "block";
    box.style.display = open ? "none" : "block";
    btn.textContent = open ? "EDGE :8366 [+]" : "EDGE :8366 [-]";
  };
  dock.appendChild(btn);
  dock.appendChild(box);
  document.body.appendChild(dock);
})();
