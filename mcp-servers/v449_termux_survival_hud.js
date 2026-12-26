(function(){
  if(document.getElementById("v449-surv-card")) return;

  var card = document.createElement("div");
  card.id = "v449-surv-card";
  card.style.cssText = "margin-top:12px;background:#081122;border:1px solid #f59e0b;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#fef3c7;";

  card.innerHTML = "<h2 style='color:#fbbf24;font-size:15px;border-bottom:1px solid #78350f;padding-bottom:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;'>" +
                   "<span>8. TERMUX AI ANTI-CLOSE SHIELD &amp; ASTRA/ALSTRA PROCESS GUARD (:8410)</span>" +
                   "<button id='v449-shield-btn' style='background:#b45309;color:#ffffff;border:1px solid #fbbf24;border-radius:4px;padding:4px 9px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>LOCK &amp; SHIELD NOW</button></h2>" +
                   "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;'>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div id='v449-status' style='color:#4ade80;font-weight:bold;font-size:13px;margin-bottom:4px;'>Survival Score: --% | WakeLock: --</div>" +
                   "<div id='v449-tmux' style='color:#38bdf8;font-size:12px;margin-bottom:4px;'>tmux Guard: -- | Procs: --</div>" +
                   "<div id='v449-act' style='color:#cbd5e1;font-size:11px;'>Last Shield: --</div>" +
                   "</div>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div style='color:#fbbf24;font-weight:bold;font-size:12px;margin-bottom:4px;'>TOP TERMUX PID MEMORY CONSUMERS (RSS MB)</div>" +
                   "<div id='v449-procs' style='font-size:11px;color:#e2e8f0;'>Scanning /proc...</div>" +
                   "</div></div>";

  document.body.appendChild(card);

  function pollShield(url){
    fetch(url || "http://localhost:8365/api/v452/surv")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d) return;
        document.getElementById("v449-status").textContent = "Survival Score: " + d.survival_score + "% | WakeLock: " + d.wake_lock;
        document.getElementById("v449-tmux").textContent = "Guard: " + d.tmux_session + " | Active Procs: " + d.child_proc_count + "/" + d.safe_proc_ceiling + " | Alstra: " + (d.alstra_linked ? "LINKED" : "STANDBY");
        document.getElementById("v449-act").textContent = "Last Action: " + d.last_shield_action;

        var list = d.top_rss_procs || Array.of();
        var rows = "";
        list.forEach(function(p){
          rows += "<div style='display:flex;justify-content:space-between;border-bottom:1px solid #1e293b;padding:2px 0;'>" +
                  "<span>PID " + p.pid + " (" + p.cmd + ")</span><strong style='color:#fbbf24;'>" + p.rss_mb + " MB</strong></div>";
        });
        document.getElementById("v449-procs").innerHTML = rows || "No active PIDs";
      }).catch(function(){});
  }

  document.getElementById("v449-shield-btn").onclick = function(){
    pollShield("http://localhost:8365/api/v452/mem_reclaim");
  };

  pollShield();
  setInterval(function(){ pollShield(); }, 12000);
})();
