(function(){
  if(document.getElementById("v435-dsn-strip")) return;
  var strip = document.createElement("div");
  strip.id = "v435-dsn-strip";
  strip.style.cssText = "position:fixed;top:28px;right:14px;z-index:99997;background:rgba(6,15,28,0.94);border:1px solid #a855f7;border-radius:6px;color:#f3e8ff;font-family:Calibri,sans-serif;font-size:11px;padding:6px 10px;box-shadow:0 0 12px rgba(168,85,247,0.28);min-width:240px;";
  strip.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;'><strong style='color:#c084fc;'>DEEPSPACE KA-BAND [v435]</strong><span id='v435-snr' style='color:#4ade80;font-weight:bold;'>-- dB</span></div>" +
                    "<div id='v435-dsn' style='color:#38bdf8;font-weight:bold;'>LOCKING DSN...</div>" +
                    "<div id='v435-doppler' style='color:#cbd5e1;margin-top:2px;'>GSO AZ/EL: -- // DOPPLER: -- kHz</div>";
  document.body.appendChild(strip);

  function refreshDsn(){
    fetch("http://localhost:8355/greensboro_24h_passes.json?t=" + Date.now())
      .then(function(r){ return r.json(); })
      .then(function(d){
        if(!d || !d.active_dsn) return;
        var snr = document.getElementById("v435-snr");
        var dsn = document.getElementById("v435-dsn");
        var dop = document.getElementById("v435-doppler");
        if(snr) snr.textContent = d.snr_db + " dB SNR";
        if(dsn) dsn.textContent = d.active_dsn + " -> " + d.target;
        if(dop) dop.textContent = "AZ " + d.azimuth_deg + "° | EL " + d.elevation_deg + "° | Δf " + d.ka_doppler_khz + " kHz | DTN:" + d.dtn_bundles;
      }).catch(function(){});
  }
  refreshDsn();
  setInterval(refreshDsn, 12000);
})();
