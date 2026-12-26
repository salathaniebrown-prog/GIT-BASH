(function(){
  if(document.getElementById("v430-bus-bar")) return;
  var bar = document.createElement("div");
  bar.id = "v430-bus-bar";
  bar.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:rgba(6,14,24,0.94);border-bottom:1px solid #00f0ff;color:#00f0ff;font-family:Calibri,sans-serif;font-size:12px;padding:4px 12px;display:flex;justify-content:space-between;align-items:center;";
  bar.innerHTML = "<span id='v430-bus-txt'>[v430 MISSION BUS] Syncing with :8355...</span><a href='http://localhost:8355' style='color:#ffd166;text-decoration:none;font-weight:bold;'>[RETURN :8355]</a>";
  document.body.prepend(bar);
  function pollBus(){
    fetch("http://localhost:8355/api/v13/mission_bus")
      .then(function(r){ return r.json(); })
      .then(function(d){
        var rows = (d && d.directives) ? d.directives : Array.of();
        var el = document.getElementById("v430-bus-txt");
        if(el && rows.length > 0){
          var top = rows[0];
          el.textContent = "[v430 BUS #" + (top.id || "-") + " | " + (top.source || "CORE") + "] " + (top.directive || "NOMINAL");
        }
      }).catch(function(){});
  }
  pollBus();
  setInterval(pollBus, 5000);
})();
