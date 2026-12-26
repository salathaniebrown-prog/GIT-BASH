(function(){
  if(document.getElementById("v456-proof-card")) return;
  var card = document.createElement("div");
  card.id = "v456-proof-card";
  card.style.cssText = "margin-top:12px;background:#081122;border:1px solid #34d399;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#ecfdf5;";
  card.innerHTML = "<h2 style='color:#34d399;font-size:15px;border-bottom:1px solid #065f46;padding-bottom:6px;margin-bottom:8px;display:flex;justify-content:space-between;'>" +
                   "<span>13. KEPLERIAN PLANET (5/5) &amp; SATELLITE (6/6) EPHEMERIS PROOF ENGINE</span>" +
                   "<span id='v456-hash' style='color:#fbbf24;font-size:12px;'>PROOF: COMPUTING...</span></h2>" +
                   "<div id='v456-summary' style='color:#38bdf8;font-weight:bold;font-size:13px;margin-bottom:6px;'>JD: -- | Planets: -- | Satellites: --</div>" +
                   "<div id='v456-grid' style='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;font-size:11px;'></div>";
  document.body.appendChild(card);

  function pollProof(){
    fetch("http://localhost:8365/api/v456/proof")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d || !d.planets) return;
        document.getElementById("v456-hash").textContent = "SHA-256 PROOF #" + d.master_proof_hash;
        document.getElementById("v456-summary").textContent = "Julian Date: " + d.julian_date + " | Verified Planets: " + d.planets_verified + " (DB Nodes: " + d.db_world_nodes + ") | Active Satellites: " + d.satellites_verified;
        var html = "";
        d.planets.forEach(function(p){
          html += "<div style='background:#0d1930;border-left:2px solid #34d399;padding:5px 7px;border-radius:3px;'>" +
                  "<strong style='color:#6ee7b7;'>" + p.planet + "</strong>" +
                  "<div style='color:#cbd5e1;'>r=" + p.r_vec_au + " AU | " + p.dist_ly + " ly</div>" +
                  "<div style='color:#fbbf24;font-size:10px;'>SIG #" + p.proof_sha + "</div></div>";
        });
        document.getElementById("v456-grid").innerHTML = html;
      }).catch(function(){});
  }
  pollProof(); setInterval(pollProof, 12000);
})();
