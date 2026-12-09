(() => {
  if (window.__astraRos2V133) return;
  window.__astraRos2V133 = true;

  let rosJoints = { shoulder_pitch: 0.2, elbow_yaw: 0.4, wrist_7dof: 0.1 };
  let tfState = "LOCKED";

  // 1. Add COLCON BUILD button & Live TF Node status into UNITREE-H1 // ROS2 + RVIZ2 card
  const mountBuildBtn = () => {
    const rosBox = document.getElementById("ros2-unitree-124");
    if (!rosBox || document.getElementById("btn-ros2-build-133")) return;

    const btn = document.createElement("button");
    btn.id = "btn-ros2-build-133";
    btn.textContent = "COLCON BUILD";
    btn.style.cssText = "width:100%;margin-top:4px;padding:3px;background:rgba(179,136,255,0.22);border:1px solid #b388ff;color:#e1bee7;font-family:monospace;font-size:8px;font-weight:bold;border-radius:3px;cursor:pointer;";
    rosBox.appendChild(btn);

    const stLine = document.createElement("div");
    stLine.id = "ros2-build-st-133";
    stLine.style.cssText = "font-size:7.5px;color:#84ffff;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
    stLine.textContent = "MESH_MEM: SYNCED // TF: LOCKED";
    rosBox.appendChild(stLine);

    btn.onclick = async () => {
      stLine.textContent = "RUNNING ANTHROPIC_ROS2_LOOP...";
      stLine.style.color = "#ffd740";
      try {
        const r = await fetch("/api/ros2_build?t=" + Date.now());
        if (r.ok) {
          const d = await r.json();
          stLine.textContent = d.ok ? `BUILD OK: ${d.result || "MESH UPDATED"}` : "BUILD WARN";
          stLine.style.color = d.ok ? "#00e676" : "#ff5252";
        }
      } catch (_) {
        stLine.textContent = "BUILD ERR // CHECK 8321";
      }
    };
  };
  setTimeout(mountBuildBtn, 900);
  setInterval(mountBuildBtn, 2500);

  // 2. Poll live /api/ros2_mesh every 1.5s and update TF status & joint angles
  async function pollRos2Mesh() {
    try {
      const r = await fetch("/api/ros2_mesh?t=" + Date.now());
      if (!r.ok) return;
      const d = await r.json();
      if (d.joints) rosJoints = d.joints;
      const nodes = d.tf_nodes || Array.of();
      const wrist = nodes.find(n => n.id === "wrist_7dof");
      if (wrist && wrist.state) tfState = wrist.state;

      const tfEl = document.getElementById("ros-tf-st");
      if (tfEl) tfEl.textContent = `${nodes.length || 3} NODES (${tfState})`;
      const stLine = document.getElementById("ros2-build-st-133");
      if (stLine && !stLine.textContent.startsWith("RUNNING")) {
        const sp = Number(rosJoints.shoulder_pitch || 0).toFixed(2);
        const ew = Number(rosJoints.elbow_yaw || 0).toFixed(2);
        stLine.textContent = `SH:${sp} EL:${ew} [${tfState}]`;
      }
    } catch (_) {}
  }
  pollRos2Mesh();
  setInterval(pollRos2Mesh, 1500);
})();
