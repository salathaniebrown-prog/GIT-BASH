(function(){
  if (window.ASTRA_V230_PERF) return;
  window.ASTRA_V230_PERF = true;

  // 1. Optimize stacked canvases for instant mobile load & smooth 60FPS
  function optimizeLayers() {
    var ids = Array.of(
      "astra-v225-photoreal",
      "astra-v226-fx",
      "astra-v227-powergrid",
      "astra-v228-cinema",
      "astra-v229-titanium"
    );
    ids.forEach(function(id) {
      var c = document.getElementById(id);
      if (c) {
        c.style.filter = "none";
        c.style.willChange = "transform";
      }
    });
  }
  setTimeout(optimizeLayers, 400);

  // 2. Build compact Upgrade & New Feed Notes Drawer
  var notes = Array.of(
    "v230 // GPU Layer Optimizer + Live Feed Notes Ledger",
    "v229 // Shaded 3D Titanium Unitree Armor + Kepler-452b",
    "v228 // Local Git Constellation Mesh (/api/git_mesh) + God-Rays",
    "v227 // Piedmont Triad Power Grid (/api/power_grid) + Substation Arcs",
    "v226 // Interactive TCP [GRASP] Laser Lock + G1/H1 Morph",
    "v225 // Giant Unitree H1 + 18-Node Golden Core + 4D Tesseract"
  );

  var saved = localStorage.getItem("ASTRA_V230_CUSTOM_NOTES") || "";

  var panel = document.createElement("div");
  panel.id = "astra-v230-notes-drawer";
  panel.style.cssText = "display:none;position:fixed;top:76px;right:10px;width:270px;max-height:58vh;overflow-y:auto;background:rgba(4,14,26,0.92);border:1px solid #00f5d4;border-radius:6px;padding:8px;z-index:95;font:10px monospace;color:#e2e8f0;box-shadow:0 8px 24px rgba(0,0,0,0.65);";

  var hdr = document.createElement("div");
  hdr.style.cssText = "display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,245,212,0.3);padding-bottom:4px;margin-bottom:6px;color:#00f5d4;font-weight:bold;";
  hdr.innerHTML = "<span>NEW FEED & UPGRADE NOTES</span><span id="v230-close" style="cursor:pointer;color:#fbbf24;">[X]</span>";
  panel.appendChild(hdr);

  var feedBox = document.createElement("div");
  feedBox.id = "v230-feed-status";
  feedBox.style.cssText = "background:rgba(14,165,233,0.12);border:1px solid rgba(56,189,248,0.35);padding:5px;border-radius:4px;margin-bottom:6px;color:#7dd3fc;";
  feedBox.textContent = "FEEDS: /api/power_grid | /api/git_mesh | /api/cockpit_bundle [READY]";
  panel.appendChild(feedBox);

  var list = document.createElement("div");
  notes.forEach(function(n) {
    var row = document.createElement("div");
    row.style.cssText = "padding:3px 0;border-bottom:1px dashed rgba(148,163,184,0.2);color:#cbd5e1;";
    row.textContent = "• " + n;
    list.appendChild(row);
  });
  panel.appendChild(list);

  var ta = document.createElement("textarea");
  ta.placeholder = "Add upgrade / new feed notes here...";
  ta.value = saved;
  ta.style.cssText = "width:100%;height:54px;margin-top:6px;background:#020813;color:#00f5d4;border:1px solid #0284c7;border-radius:4px;padding:4px;font:10px monospace;resize:none;";
  ta.oninput = function() {
    localStorage.setItem("ASTRA_V230_CUSTOM_NOTES", ta.value);
  };
  panel.appendChild(ta);

  document.body.appendChild(panel);

  document.getElementById("v230-close").onclick = function() {
    panel.style.display = "none";
  };

  function injectBtn() {
    var host = document.getElementById("v224-bloom-btn");
    var bar = (host && host.parentElement) || document.querySelector("header") || document.body;
    if (document.getElementById("v230-notes-btn")) return;
    var btn = document.createElement("button");
    btn.id = "v230-notes-btn";
    btn.textContent = "NOTES";
    btn.style.cssText = "background:#09151e;color:#00f5d4;border:1px solid #00f5d4;padding:3px 7px;font:600 10px monospace;border-radius:4px;margin-left:4px;cursor:pointer;";
    btn.onclick = function() {
      panel.style.display = panel.style.display === "none" ? "block" : "none";
    };
    bar.appendChild(btn);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectBtn);
  } else {
    injectBtn();
  }
})();
