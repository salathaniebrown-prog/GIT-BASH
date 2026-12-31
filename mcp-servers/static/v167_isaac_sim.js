(function () {
  if (window.__ASTRA_V167_ACTIVE) return;
  window.__ASTRA_V167_ACTIVE = true;

  let selectedModel = "unitree_g1";

  function mountIsaacStrip() {
    const dock = document.getElementById("astra-v154-dock");
    if (!dock || document.getElementById("v167-isaac-row")) return;

    const row = document.createElement("div");
    row.id = "v167-isaac-row";
    row.style.cssText = "margin-top:3px;padding-top:3px;border-top:1px solid rgba(118,185,0,0.45);display:flex;justify-content:space-between;align-items:center;font:9px monospace;color:#b8ff66;";

    const lbl = document.createElement("span");
    lbl.id = "v167-isaac-txt";
    lbl.textContent = "ISAAC USD // PHYSX5 INIT...";

    const btnBox = document.createElement("span");
    const models = Array.of(
      Array.of("unitree_g1", "G1"),
      Array.of("unitree_h1", "H1"),
      Array.of("franka_vla7b", "VLA7B")
    );
    for (let i = 0; i < models.length; i++) {
      const pair = models.at(i);
      const b = document.createElement("button");
      b.textContent = pair.at(1);
      b.style.cssText = "background:#142604;color:#b8ff66;border:1px solid #76b900;font:8px monospace;padding:1px 4px;border-radius:3px;margin-left:2px;";
      b.addEventListener("click", function () {
        selectedModel = pair.at(0);
        pollIsaacSim(true);
      });
      btnBox.appendChild(b);
    }

    row.appendChild(lbl);
    row.appendChild(btnBox);
    dock.appendChild(row);
  }

  function applyJointsToWebGL(j) {
    const sc = window.__ASTRA_SCENE || window.scene;
    if (!sc || typeof sc.traverse !== "function" || !j) return;
    sc.traverse(function (obj) {
      const nm = String(obj.name || "").toLowerCase();
      if (nm.includes("arm") || nm.includes("shoulder") || nm.includes("h1") || nm.includes("g1")) {
        obj.rotation.x = Number(j.left_shoulder_pitch) || 0;
        obj.rotation.z = Number(j.left_elbow) || 0;
      }
      if (nm.includes("torso")) {
        obj.rotation.y = Number(j.torso_yaw) || 0;
      }
    });
  }

  async function pollIsaacSim(swapModel) {
    mountIsaacStrip();
    const lbl = document.getElementById("v167-isaac-txt");
    if (!lbl) return;
    try {
      const url = swapModel
        ? "http://localhost:8321/api/isaac_sim?model=" + encodeURIComponent(selectedModel)
        : "http://localhost:8321/api/isaac_sim";
      const res = await fetch(url);
      const d = await res.json();
      const j = d.joints || {};
      applyJointsToWebGL(j);
      lbl.textContent = "ISAAC [" + d.stage_prim.replace("/World/", "") + "] " + d.physx_hz + "Hz | F:" + d.contact_force_n + "N";
    } catch (e) {
      lbl.textContent = "ISAAC // SYNCING";
    }
  }

  setInterval(function () { pollIsaacSim(false); }, 1200);
  pollIsaacSim(false);
})();
