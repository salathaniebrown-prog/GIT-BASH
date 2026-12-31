(() => {
  if (window._astraRos2MeshV130) return;
  window._astraRos2MeshV130 = true;
  let meshState = { runs: [], tf_nodes: [], joints: {} };
  let building = false;

  async function pollRos2Mesh() {
    try {
      const r = await fetch("/api/ros2_mesh");
      if (r.ok) {
        meshState = await r.json();
        window._unitreeJoints = meshState.joints || {};
      }
    } catch (_) {}
  }
  pollRos2Mesh();
  setInterval(pollRos2Mesh, 1200);

  window.addEventListener("pointerdown", async (e) => {
    const c = document.querySelector("canvas");
    if (!c || building) return;
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);
    const ox = c.width - 216, oy = 84;
    if (x >= ox && x <= ox + 202 && y >= oy && y <= oy + 104) {
      building = true;
      try { await fetch("/api/ros2_build"); await pollRos2Mesh(); } catch (_) {}
      building = false;
    }
  });

  function drawLearnedMeshHUD() {
    const c = document.querySelector("canvas");
    if (c) {
      const ctx = c.getContext("2d");
      const ox = c.width - 216, oy = 84;
      ctx.save();
      ctx.fillStyle = building ? "rgba(40, 28, 6, 0.85)" : "rgba(6, 16, 28, 0.78)";
      ctx.strokeStyle = building ? "#ffd740" : "rgba(0, 229, 255, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(ox, oy, 202, 104);
      ctx.strokeRect(ox, oy, 202, 104);

      ctx.font = "bold 9px monospace";
      ctx.fillStyle = building ? "#ffd740" : "#00e5ff";
      ctx.fillText(building ? "COLCON MESH LEARNING..." : `ROS2 MESH [RUNS:${meshState.runs.length}] [TAP:BUILD]`, ox + 8, oy + 14);

      (meshState.tf_nodes || []).forEach((n, i) => {
        const ny = oy + 32 + i * 17;
        ctx.fillStyle = n.state === "LEARNING" ? "#ffd740" : "#69f0ae";
        ctx.beginPath();
        ctx.arc(ox + 14, ny - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "8.5px monospace";
        ctx.fillStyle = "#e0f7fa";
        ctx.fillText(`${n.id} (${n.xyz.join(",")})`, ox + 24, ny);
      });

      const j = meshState.joints || {};
      ctx.font = "8px monospace";
      ctx.fillStyle = "#80deea";
      ctx.fillText(`JNT S:${j.shoulder_pitch ?? 0} E:${j.elbow_yaw ?? 0} W:${j.wrist_7dof ?? 0}`, ox + 8, oy + 95);
      ctx.restore();
    }
    requestAnimationFrame(drawLearnedMeshHUD);
  }
  requestAnimationFrame(drawLearnedMeshHUD);
})();
