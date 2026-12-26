(function(){
  if(document.getElementById("v436-wf-deck")) return;

  var box = document.createElement("div");
  box.id = "v436-wf-deck";
  box.style.cssText = "position:fixed;top:68px;left:14px;z-index:99996;background:rgba(6,13,24,0.95);border:1px solid #10b981;border-radius:6px;color:#ecfdf5;font-family:Calibri,sans-serif;font-size:12px;padding:8px 10px;box-shadow:0 0 14px rgba(16,185,129,0.25);width:290px;";

  box.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(16,185,129,0.35);padding-bottom:4px;margin-bottom:6px;'>" +
                  "<strong style='color:#34d399;'>WORKFLOW TEMPLATES [v438 LIVE]</strong>" +
                  "<button id='v436-wf-min' style='background:#064e3b;color:#6ee7b7;border:1px solid #34d399;border-radius:3px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;padding:1px 6px;'>HIDE</button>" +
                  "</div>" +
                  "<div id='v436-wf-list' style='display:flex;flex-direction:column;gap:4px;max-height:240px;overflow-y:auto;'>Loading templates...</div>" +
                  "<div id='v436-wf-foot' style='margin-top:6px;padding-top:4px;border-top:1px solid rgba(16,185,129,0.25);display:flex;justify-content:space-between;align-items:center;gap:6px;'>" +
                  "<span id='v436-wf-status' style='color:#94a3b8;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:175px;'>Click any card to execute</span>" +
                  "<button id='v436-run-all' style='background:#059669;color:#ffffff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>RUN ALL</button>" +
                  "</div>";

  document.body.appendChild(box);

  var hidden = false;
  document.getElementById("v436-wf-min").onclick = function(){
    hidden = !hidden;
    document.getElementById("v436-wf-list").style.display = hidden ? "none" : "flex";
    document.getElementById("v436-wf-foot").style.display = hidden ? "none" : "flex";
    this.textContent = hidden ? "OPEN" : "HIDE";
  };

  function runTemplate(tid, label){
    var st = document.getElementById("v436-wf-status");
    st.textContent = "Running " + label + "...";
    st.style.color = "#fbbf24";
    fetch("http://localhost:8355/api/v13/run_template?id=" + encodeURIComponent(tid))
      .then(function(r){ return r.json(); })
      .then(function(res){
        st.textContent = res.ok ? ("OK: " + res.output) : ("ERR: " + res.output);
        st.style.color = res.ok ? "#4ade80" : "#f87171";
      })
      .catch(function(){
        st.textContent = "Exec failed (:8355)";
        st.style.color = "#f87171";
      });
  }

  document.getElementById("v436-run-all").onclick = function(){
    runTemplate("wf_08_chained_master_pipeline", "RUN ALL");
  };

  fetch("http://localhost:8355/v436_templates_manifest.json?t=" + Date.now())
    .then(function(r){ return r.json(); })
    .then(function(d){
      var items = (d && d.templates) ? d.templates : Array.of();
      var list = document.getElementById("v436-wf-list");
      list.innerHTML = "";
      items.forEach(function(t){
        var row = document.createElement("div");
        row.style.cssText = "background:rgba(15,23,42,0.88);border:1px solid rgba(52,211,153,0.3);border-radius:4px;padding:4px 6px;cursor:pointer;";
        row.innerHTML = "<div style='display:flex;justify-content:space-between;'><strong style='color:#6ee7b7;font-size:11px;'>" + t.title + "</strong><span style='color:#fbbf24;font-size:10px;'>[RUN] " + t.category + "</span></div>" +
                        "<div style='color:#cbd5e1;font-size:10px;'>" + t.desc + "</div>";
        row.onclick = function(){ runTemplate(t.id, t.title); };
        list.appendChild(row);
      });
    })
    .catch(function(){
      document.getElementById("v436-wf-list").textContent = "Manifest offline (:8355)";
    });
})();
