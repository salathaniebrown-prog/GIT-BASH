(() => {
  if (window._astraRos2MeshV129) return;
  window._astraRos2MeshV129 = true;
  let meshState = { runs: [], tf_nodes: [] };

  async function pollRos2Mesh() {
    try {
      const r = await fetch("/api/ros2_mesh");
      if (r.ok) meshState = await r.json();
    } catch (_) {}
  }
  pollRos2Mesh();
  setInterval(pollRos2Mesh, 3000);

  function drawLearnedMeshHUD() {
    const c = document.querySelector("canvas");
    if (c) {
      const ctx = c.getContext("2d");
      const w = c.width, h = c.height;
      const ox = w - 210, oy = 84;
      ctx.save();
      ctx.fillStyle = "rgba(6, 16, 28, 0.72)";
      ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.fillRect(ox, oy, 196, 86);
      ctx.strokeRect(ox, oy, 196, 86);

      ctx.font = "bold 9px monospace";
      ctx.fillStyle = "#00e5ff";
      ctx.fillText(`ROS2 LEARNED MESH [RUNS:${meshState.runs.length}]`, ox + 8, oy + 14);

      (meshState.tf_nodes || []).forEach((n, i) => {
        const ny = oy + 32 + i * 18;
        ctx.fillStyle = n.state === "LEARNING" ? "#ffd740" : "#69f0ae";
        ctx.beginPath();
        ctx.arc(ox + 14, ny - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "8.5px monospace";
        ctx.fillStyle = "#e0f7fa";
        ctx.fillText(`${n.id} (${n.xyz.join(",")})`, ox + 24, ny);
      });
      ctx.restore();
    }
    requestAnimationFrame(drawLearnedMeshHUD);
  }
  requestAnimationFrame(drawLearnedMeshHUD);
})();
