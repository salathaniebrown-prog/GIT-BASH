(function(){
  if(document.getElementById("v437-art-hud")) return;

  var panel = document.createElement("div");
  panel.id = "v437-art-hud";
  panel.style.cssText = "position:fixed;bottom:14px;right:240px;z-index:99995;background:rgba(7,12,26,0.95);border:1px solid #f59e0b;border-radius:6px;color:#fef3c7;font-family:Calibri,sans-serif;font-size:11px;padding:7px 10px;box-shadow:0 0 14px rgba(245,158,11,0.28);width:285px;";

  panel.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(245,158,11,0.35);padding-bottom:3px;margin-bottom:5px;'>" +
                    "<strong style='color:#fbbf24;'>5D MESH ARTIFACTS [5/5]</strong>" +
                    "<button id='v437-art-btn' style='background:#451a03;color:#fde68a;border:1px solid #f59e0b;border-radius:3px;cursor:pointer;font-family:Calibri,sans-serif;font-size:10px;padding:1px 6px;'>HIDE</button>" +
                    "</div>" +
                    "<div id='v437-art-rows' style='display:flex;flex-direction:column;gap:3px;'>Syncing 5D manifold...</div>";

  document.body.appendChild(panel);

  var folded = false;
  document.getElementById("v437-art-btn").onclick = function(){
    folded = !folded;
    document.getElementById("v437-art-rows").style.display = folded ? "none" : "flex";
    this.textContent = folded ? "OPEN" : "HIDE";
  };

  function pollArtifacts(){
    fetch("http://localhost:8355/v437_artifacts_live.json?t=" + Date.now())
      .then(function(r){ return r.json(); })
      .then(function(d){
        var list = (d && d.artifacts) ? d.artifacts : Array.of();
        var box = document.getElementById("v437-art-rows");
        if(!box || list.length === 0) return;
        var html = "";
        list.forEach(function(a){
          html += "<div style='background:rgba(15,23,42,0.88);border-left:2px solid #f59e0b;padding:3px 6px;border-radius:3px;'>" +
                  "<div style='display:flex;justify-content:space-between;'><strong style='color:#fcd34d;'>" + a.id + " // " + a.name + "</strong><span style='color:#38bdf8;'>" + a.world + "</span></div>" +
                  "<div style='color:#cbd5e1;font-size:10px;'>W:" + a.w + " | V:" + a.v + " | XYZ(" + a.x + "," + a.y + "," + a.z + ") | #" + a.sig + "</div>" +
                  "</div>";
        });
        box.innerHTML = html;
      }).catch(function(){});
  }

  pollArtifacts();
  setInterval(pollArtifacts, 12000);
})();
