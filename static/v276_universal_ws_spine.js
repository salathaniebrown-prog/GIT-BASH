(function () {
  const prev = document.getElementById("astra-univ-spine-card");
  if (prev) prev.remove();

  const card = document.createElement("div");
  card.id = "astra-univ-spine-card";
  card.style.cssText = Array.of(
    "position:fixed", "top:44px", "left:12px", "width:310px",
    "z-index:9998", "background:rgba(3,9,16,0.93)",
    "border:1px solid #00ff9d", "border-radius:4px",
    "padding:6px 8px", "font-family:monospace", "font-size:10px",
    "color:#d8f8ff", "box-shadow:0 0 12px rgba(0,255,157,0.22)"
  ).join(";");
  card.innerHTML = "<b style='color:#00ff9d'>UNIVERSAL SPINE 24/7 // CONNECTING...</b>";
  document.body.appendChild(card);

  let es = null;
  let retryMs = 1000;

  function connectSpine() {
    if (es) { try { es.close(); } catch (e) {} }
    es = new EventSource("http://localhost:8321/api/universal_spine_sse");

    es.addEventListener("spine", function (ev) {
      retryMs = 1000;
      try {
        const d = JSON.parse(ev.data);
        window.ASTRA_UNIFIED_SPINE = d;
        const c = d.crypto_hmac || {};
        const s = d.satellite_512 || {};
        const r = d.unitree_robot_kinematics || {};
        card.style.borderColor = "#00ff9d";
        card.innerHTML = Array.of(
          "<div style='display:flex;justify-content:space-between;margin-bottom:3px'>",
          "<b style='color:#00ff9d'>⚡ SPINE 24/7 [SEQ #" + d.seq + "]</b>",
          "<span style='color:#00f0ff'>SAT:" + s.active_lock + "/" + s.max_sats + "</span></div>",
          "<div><span style='color:#ffbe0b'>COIN-HMAC:</span> " + c.sig_sha256 + "</div>",
          "<div><span style='color:#5ce1e6'>ORBIT-KA:</span> " + s.ka_freq_ghz + "GHz | PHASE:" + s.orbital_phase_rad + "rad</div>",
          "<div><span style='color:#5ce1e6'>ROBOT-7DOF:</span> YAW:" + r.torso_yaw_deg + "° | REACH:" + r.arm_7dof_reach_m + "m | " + r.grip_torque_nm + "Nm</div>"
        ).join("");
      } catch (e) {}
    });

    es.onerror = function () {
      card.style.borderColor = "#ffbe0b";
      card.innerHTML = "<b style='color:#ffbe0b'>⚡ SPINE 24/7 // AUTO-HEALING (" + (retryMs / 1000) + "s)...</b>";
      try { es.close(); } catch (e) {}
      setTimeout(connectSpine, retryMs);
      retryMs = Math.min(5000, retryMs + 1000);
    };
  }

  connectSpine();
})();
