(function(){
  if(document.getElementById("v458-naval-card")) return;
  var card = document.createElement("div");
  card.id = "v458-naval-card";
  card.style.cssText = "margin-top:12px;background:#081122;border:1px solid #38bdf8;border-radius:6px;padding:12px;font-family:Calibri,sans-serif;color:#e0f2fe;";
  card.innerHTML = "<h2 style='color:#38bdf8;font-size:15px;border-bottom:1px solid #1e3a5f;padding-bottom:6px;margin-bottom:8px;display:flex;justify-content:space-between;'>" +
                   "<span>14. NAVAL AESA RADAR + HEL LASER + MACH-SOLAR WIFI-7 MLO BROADBAND (:8365)</span>" +
                   "<span id='v458-sig' style='color:#fbbf24;font-size:12px;'>SYNCING...</span></h2>" +
                   "<div id='v458-row1' style='color:#4ade80;font-weight:bold;font-size:13px;margin-bottom:4px;'>AESA Radar: -- | HEL Laser: -- kW</div>" +
                   "<div id='v458-row2' style='color:#c084fc;font-size:12px;'>Mach Track: -- | Solar Flux: -- W/m2 | Wi-Fi 7 MLO: -- Gbps | Credits: --</div>";
  document.body.appendChild(card);

  function pollNaval(){
    fetch("http://localhost:8365/api/v458/naval")
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d || !d.aesa_radar) return;
        document.getElementById("v458-sig").textContent = "PROOF #" + d.proof_sha;
        document.getElementById("v458-row1").textContent = "AESA: " + d.aesa_radar.band + " @ " + d.aesa_radar.scan_hz + " Hz (" + d.aesa_radar.tracks + " tracks) | HEL Laser: " + d.laser_hel.output_kw + " kW [" + d.laser_hel.beam_lock + "]";
        document.getElementById("v458-row2").textContent = "Mach " + d.hypersonic_solar.mach + " | Solar: " + d.hypersonic_solar.solar_irradiance_wm2 + " W/m2 | Wi-Fi 7 (" + d.wifi7_broadband.channel + "): " + d.wifi7_broadband.throughput_gbps + " Gbps | BW Credits: " + d.wifi7_broadband.solar_bw_credits;
      }).catch(function(){});
  }
  pollNaval(); setInterval(pollNaval, 12000);
})();
