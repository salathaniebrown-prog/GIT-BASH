(function(){
  if(document.getElementById("v445-agent-card")) return;

  var wrap = document.createElement("div");
  wrap.id = "v445-agent-card";
  wrap.style.cssText = "margin-top:12px;background:#081122;border:1px solid #a855f7;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#f3e8ff;";

  wrap.innerHTML = "<h2 style='color:#c084fc;font-size:15px;border-bottom:1px solid #3b0764;padding-bottom:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;'>" +
                   "<span>4. CONTEXT ENGINEERING // PLAN MODE &amp; SPECIALIZED SUB-AGENTS (:8390)</span>" +
                   "<span id='v445-badge' style='color:#4ade80;font-size:12px;'>4 SKILLS READY</span></h2>" +
                   "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;'>" +
                   "<div>" +
                   "<input id='v445-goal' placeholder='Enter goal-driven build task (e.g. orbital_telemetry_parser)...' style='background:#0f172a;color:#f8fafc;border:1px solid #6b21a8;border-radius:4px;padding:6px 8px;font-family:Calibri,sans-serif;font-size:13px;width:100%;margin-bottom:8px;'>" +
                   "<div style='display:flex;gap:8px;margin-bottom:8px;'>" +
                   "<button id='v445-plan-btn' style='flex:1;background:#3b0764;color:#e9d5ff;border:1px solid #a855f7;border-radius:4px;padding:6px;cursor:pointer;font-family:Calibri,sans-serif;font-size:12px;font-weight:bold;'>1. PLAN MODE (VERIFY DAG)</button>" +
                   "<button id='v445-comp-btn' style='flex:1;background:#065f46;color:#ecfdf5;border:1px solid #34d399;border-radius:4px;padding:6px;cursor:pointer;font-family:Calibri,sans-serif;font-size:12px;font-weight:bold;'>2. COMPOSER EXEC (4 AGENTS)</button>" +
                   "</div>" +
                   "<pre id='v445-out' style='background:#020617;border:1px solid #1e293b;border-radius:4px;padding:8px;font-size:11px;color:#e9d5ff;max-height:170px;overflow:auto;'>Plan Mode prevents costly root-file errors before composing...</pre>" +
                   "</div>" +
                   "<div>" +
                   "<div style='color:#38bdf8;font-weight:bold;font-size:12px;margin-bottom:4px;'>SPECIALIZED SUB-AGENT SKILLS &amp; COMPOUND MEMORY</div>" +
                   "<div id='v445-skills' style='font-size:11px;color:#cbd5e1;'>Loading sub-agent skills...</div>" +
                   "</div></div>";

  document.body.appendChild(wrap);

  function loadContext(){
    fetch("http://localhost:8365/api/v452/ctx")
      .then(function(r){ return r.json(); })
      .then(function(d){
        var skills = (d && d.skills) ? d.skills : Array.of();
        var mem = (d && d.compound_memory) ? d.compound_memory : Array.of();
        var mods = (d && d.subagent_modules) ? d.subagent_modules : Array.of();
        document.getElementById("v445-badge").textContent = skills.length + " SKILLS | " + mods.length + " MODULES";
        var html = "";
        skills.forEach(function(s){
          html += "<div style='background:#0d1930;border-left:2px solid #a855f7;padding:4px 6px;margin-bottom:4px;border-radius:3px;'>" +
                  "<strong style='color:#e879f9;'>" + s.agent + "</strong> — <span style='color:#38bdf8;'>" + s.scope + "</span>" +
                  "<div style='color:#94a3b8;font-size:10px;'>" + s.invariants + "</div></div>";
        });
        html += "<div style='margin-top:6px;color:#fbbf24;font-weight:bold;'>Compound Memory Entries: " + mem.length + " | Subagent Modules: " + (mods.join(", ") || "none yet") + "</div>";
        document.getElementById("v445-skills").innerHTML = html;
      }).catch(function(){});
  }

  document.getElementById("v445-plan-btn").onclick = function(){
    var g = document.getElementById("v445-goal").value || "autonomous_sensor_fusion";
    fetch("http://localhost:8365/api/v452/ctxplan?goal=" + encodeURIComponent(g))
      .then(function(r){ return r.json(); })
      .then(function(d){
        document.getElementById("v445-out").textContent = JSON.stringify(d, null, 2);
        loadContext();
      });
  };

  document.getElementById("v445-comp-btn").onclick = function(){
    var g = document.getElementById("v445-goal").value || "autonomous_sensor_fusion";
    fetch("http://localhost:8365/api/v452/ctxcompose?goal=" + encodeURIComponent(g))
      .then(function(r){ return r.json(); })
      .then(function(d){
        document.getElementById("v445-out").textContent = JSON.stringify(d, null, 2);
        loadContext();
      });
  };

  loadContext();
  setInterval(loadContext, 6000);
})();
