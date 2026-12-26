(function(){
  if(document.getElementById("v447-k8s-card")) return;

  var card = document.createElement("div");
  card.id = "v447-k8s-card";
  card.style.cssText = "margin-top:12px;background:#081122;border:1px solid #22c55e;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#dcfce7;";

  card.innerHTML = "<h2 style='color:#4ade80;font-size:15px;border-bottom:1px solid #14532d;padding-bottom:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;'>" +
                   "<span>6. KUBERNETES DRA AUTOSCALER &amp; NVIDIA GPU OPERATOR AUTOMATION (:8400)</span>" +
                   "<button id='v447-burst-btn' style='background:#15803d;color:#ffffff;border:1px solid #4ade80;border-radius:4px;padding:4px 8px;cursor:pointer;font-family:Calibri,sans-serif;font-size:11px;font-weight:bold;'>INJECT MAP API BURST (+45Q)</button></h2>" +
                   "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;'>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div id='v447-scale-line' style='color:#38bdf8;font-weight:bold;font-size:13px;margin-bottom:4px;'>Queue: -- | Map API: -- RPS | Replicas: --/16</div>" +
                   "<div id='v447-dra-line' style='color:#fbbf24;font-size:12px;margin-bottom:4px;'>DRA Claim Profile: --</div>" +
                   "<div id='v447-evt-line' style='color:#94a3b8;font-size:11px;'>Last Reconcile: --</div>" +
                   "</div>" +
                   "<div style='background:#0d1930;border:1px solid #1e293b;border-radius:4px;padding:8px;'>" +
                   "<div style='color:#4ade80;font-weight:bold;font-size:12px;margin-bottom:4px;'>GPU OPERATOR RUNTIME &amp; DEVICE PLUGINS</div>" +
                   "<div id='v447-ops' style='display:flex;flex-wrap:wrap;gap:5px;font-size:11px;'>Probing GPU Operator...</div>" +
                   "</div></div>";

  document.body.appendChild(card);

  function pollK8s(url){
    fetch(url || "http://localhost:8365/api/v452/k8s")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d) return;
        document.getElementById("v447-scale-line").textContent = "Queue Depth: " + d.queue_depth + " jobs | Map API: " + d.map_api_rps + " RPS | GPU Pods: " + d.replicas + "/" + d.max_replicas;
        document.getElementById("v447-dra-line").textContent = "DRA ResourceClaim: " + d.dra_claim_profile + " (VRAM0: " + (d.hw_feed ? d.hw_feed.vram0_pct : "--") + "%)";
        document.getElementById("v447-evt-line").textContent = "Mode: " + d.k8s_mode + " | Last: " + d.last_scale_event;

        var comps = d.operator_components || Array.of();
        var badges = "";
        comps.forEach(function(c){
          badges += "<span style='background:#052e16;border:1px solid #22c55e;border-radius:3px;padding:2px 6px;color:#bbf7d0;'>" + c.component + " (" + c.version + ") [" + c.status + "]</span>";
        });
        document.getElementById("v447-ops").innerHTML = badges;
      }).catch(function(){});
  }

  document.getElementById("v447-burst-btn").onclick = function(){
    pollK8s("http://localhost:8365/api/v452/k8sburst?q=45");
  };

  pollK8s();
  setInterval(function(){ pollK8s(); }, 12000);
})();
