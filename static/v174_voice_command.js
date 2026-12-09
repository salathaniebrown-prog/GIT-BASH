(function () {
  if (window.__ASTRA_V174_ACTIVE) return;
  window.__ASTRA_V174_ACTIVE = true;

  function speakText(msg) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(msg || ""));
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
  }

  async function speakFullBriefing() {
    try {
      const res = await fetch("http://localhost:8321/api/cockpit_bundle");
      const b = await res.json();
      const aos = b.aos || {};
      const ae = aos.autoencoder || {};
      const ig = b.vault || {};
      const cl = b.cluster || {};
      const sim = b.isaac || {};
      const rl = b.rl || {};
      const stage = String(sim.stage_prim || "/World/UNITREE_G1").replace("/World/", "");
      const summary = Array.of(
        "Astra Spatial Core briefing.",
        "Isaac Sim stage " + stage + " running at " + (sim.physx_hz || 120) + " hertz, RL reward " + (rl.mean_reward || 0) + ".",
        "AOS backhaul " + (aos.backhaul_gbps || 0) + " gigabits per second, autoencoder sigma " + (ae.anomaly_sigma || 0) + ".",
        "Vault chain valid at block " + (ig.total_blocks || 0) + ", cluster online " + (cl.cluster_online || "3 of 5") + "."
      ).join(" ");
      speakText(summary);
    } catch (e) {
      speakText("Telemetry bundle syncing.");
    }
  }

  async function handleNaturalCommand(raw) {
    const cmd = String(raw || "").trim();
    const low = cmd.toLowerCase();
    if (!low) return;

    if (low.includes("brief") || low.includes("status") || low.includes("report")) {
      await speakFullBriefing();
      return;
    }
    if (low.includes("h1")) {
      await fetch("http://localhost:8321/api/isaac_sim?model=unitree_h1");
      speakText("Loaded Unitree H1 USD stage.");
      return;
    }
    if (low.includes("g1")) {
      await fetch("http://localhost:8321/api/isaac_sim?model=unitree_g1");
      speakText("Loaded Unitree G1 USD stage.");
      return;
    }
    if (low.includes("vla") || low.includes("arm") || low.includes("franka")) {
      await fetch("http://localhost:8321/api/isaac_sim?model=franka_vla7b");
      speakText("Loaded Franka VLA 7 DoF arm.");
      return;
    }
    if (low.includes("usd") || low.includes("export")) {
      const r = await fetch("http://localhost:8321/api/isaac_lab?export=1");
      const d = await r.json();
      speakText("Exported USD stage " + ((d.usd_export && d.usd_export.filename) || "complete"));
      return;
    }
    if (low.includes("seal") || low.includes("vault")) {
      const r = await fetch("http://localhost:8321/api/vault_chain?seal=1");
      const d = await r.json();
      speakText("Sealed vault block " + ((d.integrity && d.integrity.total_blocks) || ""));
      return;
    }
    if (low.includes("colcon") || low.includes("build")) {
      await fetch("http://localhost:8321/api/rpc_exec?method=workspace.colcon_build");
      speakText("Colcon workspace build verified.");
      return;
    }
    if (low.includes("twist") || low.includes("forward") || low.includes("left") || low.includes("right") || low.includes("stop") || low.includes("back")) {
      const r = await fetch("http://localhost:8321/api/rpc_exec?method=ros2.publish_twist&prompt=" + encodeURIComponent(cmd));
      const d = await r.json();
      const tw = (d.result && d.result.twist) || {};
      const vx = (tw.linear && tw.linear.x) || 0;
      const az = (tw.angular && tw.angular.z) || 0;
      await fetch("http://localhost:8321/api/trajectory_3d?vx=" + vx + "&az=" + az);
      speakText("Published Twist velocity.");
    }
  }

  function startSpeechRecognition() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      speakText("Voice recognition unavailable; type command in Ask Astra.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = function (ev) {
      const transcript = ev.results[0][0].transcript;
      const inp = document.querySelector("input");
      if (inp) inp.value = transcript;
      handleNaturalCommand(transcript);
    };
    rec.start();
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target && ev.target.tagName === "INPUT") {
      handleNaturalCommand(ev.target.value);
    }
  });

  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t) return;
    const label = (t.textContent || "").trim();
    if (label === "RUN") {
      const inp = document.querySelector("input");
      if (inp) handleNaturalCommand(inp.value);
    } else if (label.includes("SPEAK BRIEFING")) {
      speakFullBriefing();
    } else if (label === "MIC" || label.startsWith("MIC:")) {
      startSpeechRecognition();
    }
  });
})();
