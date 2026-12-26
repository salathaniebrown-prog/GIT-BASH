(function(){
  if(document.getElementById("v450-edge-card")) return;

  var card = document.createElement("div");
  card.id = "v450-edge-card";
  card.style.cssText = "margin-top:12px;background:#081122;border:1px solid #38bdf8;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#e0f2fe;";

  card.innerHTML = "<h2 style='color:#38bdf8;font-size:15px;border-bottom:1px solid #1e3a5f;padding-bottom:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;'>" +
                   "<span>9. LINUX EDGE UNCAPPED RAM + IBM ASTRA DB + LOCAL GITOPS CI (:8415)</span>" +
                   "<button id='v450-boost-btn' style='background:#0284c7;color:#ffffff;border:1px solid #38bdf8;border-radius:4px;padding:4px 9px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>UNLOCK &amp; SYNC NOW</button></h2>" +
                   "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;'>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div style='color:#4ade80;font-weight:bold;font-size:12px;margin-bottom:4px;'>UNCAPPED KERNEL &amp; MMAP LIMITS</div>" +
                   "<div id='v450-caps' style='color:#cbd5e1;font-size:12px;'>Probing RLIMIT_AS / MMAP...</div>" +
                   "</div>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div style='color:#c084fc;font-weight:bold;font-size:12px;margin-bottom:4px;'>IBM ASTRA EDGE &amp; LOCAL BARE-METAL GIT</div>" +
                   "<div id='v450-ibm' style='color:#fde047;font-size:12px;margin-bottom:3px;'>IBM Astra: --</div>" +
                   "<div id='v450-git' style='color:#38bdf8;font-size:11px;'>Git Edge Mirror: --</div>" +
                   "</div></div>";

  document.body.appendChild(card);

  function pollEdge(url){
    fetch(url || "http://localhost:8365/api/v452/edge")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d) return;
        var c = d.ram_caps || {};
        document.getElementById("v450-caps").textContent = "VIRT_MEM: " + (c.RLIMIT_AS_VIRT_MEM || "UNLIMITED") + " | STACK: " + (c.RLIMIT_STACK || "UNLIMITED") + " | SQLITE: " + (c.SQLITE_MMAP || "256MB") + " | FD: " + (c.RLIMIT_NOFILE || 65535);
        if(d.ibm_astra){
          document.getElementById("v450-ibm").textContent = d.ibm_astra.status + " | Docs: " + d.ibm_astra.docs_synced + " @ " + d.ibm_astra.last_sync;
        }
        if(d.git_edge){
          document.getElementById("v450-git").textContent = "HEAD: " + d.git_edge.head_commit + " (" + d.git_edge.branch + ") | " + d.git_edge.ci_status;
        }
      }).catch(function(){});
  }

  document.getElementById("v450-boost-btn").onclick = function(){
    pollEdge("http://localhost:8365/api/v452/mem_reclaim");
  };

  pollEdge();
  setInterval(function(){ pollEdge(); }, 12000);
})();
