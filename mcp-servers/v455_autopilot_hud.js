(function(){
  if(document.getElementById("v455-auto-bar")) return;
  var box = document.getElementById("v454-causal-card") || document.body;
  var row = document.createElement("div");
  row.id = "v455-auto-bar";
  row.style.cssText = "margin-top:8px;padding:6px 8px;background:#0f172a;border:1px solid #34d399;border-radius:4px;display:flex;justify-content:space-between;align-items:center;font-family:Calibri,sans-serif;font-size:12px;color:#d1fae5;";
  row.innerHTML = "<span id='v455-txt'>[v455 AUTOPILOT] Probing Bayesian threshold...</span>" +
                  "<button id='v455-btn' style='background:#059669;color:#fff;border:none;border-radius:3px;padding:3px 8px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>AUTOPILOT: ON</button>";
  box.appendChild(row);
  var isOn = true;
  function poll(q){
    fetch("http://localhost:8365/api/v455/autopilot" + (q || ""))
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d || !d.autopilot) return;
        isOn = d.autopilot.enabled;
        var b = document.getElementById("v455-btn");
        b.textContent = isOn ? "AUTOPILOT: ON" : "AUTOPILOT: OFF";
        b.style.background = isOn ? "#059669" : "#991b1b";
        document.getElementById("v455-txt").textContent = "[v455 AUTOPILOT #" + d.autopilot.executions + "] Last Fix: " + d.autopilot.last_fix + " (" + d.autopilot.last_ts + ")";
      }).catch(function(){});
  }
  document.getElementById("v455-btn").onclick = function(){ poll("?toggle=" + (isOn ? "off" : "on")); };
  poll(); setInterval(function(){ poll(); }, 12000);
})();
