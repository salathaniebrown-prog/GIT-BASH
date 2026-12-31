(function () {
  if (window.__ASTRA_V136_ACTIVE) return;
  window.__ASTRA_V136_ACTIVE = true;

  const badge = document.createElement("div");
  badge.id = "astra-v136-tf-hud";
  badge.style.cssText = "position:fixed;bottom:78px;right:12px;z-index:9999;background:rgba(6,16,28,0.88);border:1px solid #00f0ff;color:#9efcff;font:11px monospace;padding:6px 10px;border-radius:6px;pointer-events:none;box-shadow:0 0 12px rgba(0,240,255,0.28);";
  badge.textContent = "ROS2 TF2 // v136 SYNCING...";
  document.body.appendChild(badge);

  async function pollKinematics() {
    try {
      const res = await fetch("http://localhost:8321/api/ros2_tf_live");
      const d = await res.json();
      const lines = Array.of(
        "V136 // " + d.h1_stance + " (" + d.reflex_hz + "Hz)",
        "TF: " + d.frame_id,
        "TCP GRASP: " + d.gripper_aperture + "m | TORQ: " + d.torq_nm + "Nm",
        "MCP-8310: " + (d.mcp_8310 ? "ONLINE" : "STANDBY") + " | LOAD: " + d.cpu_load
      );
      badge.innerText = lines.join("\n");
    } catch (e) {
      badge.innerText = "V136 // RECONNECTING LOCALHOST:8321";
    }
  }

  setInterval(pollKinematics, 1200);
  pollKinematics();
})();
