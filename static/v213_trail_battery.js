(function () {
  if (window.__ASTRA_V213_ACTIVE) return;
  window.__ASTRA_V213_ACTIVE = true;

  const trailPts = Array.of();
  let trailLine = null;
  let lastCount = 0;

  function ensureTrail(scene) {
    if (!window.THREE || trailLine) return;
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85 });
    trailLine = new THREE.Line(geo, mat);
    trailLine.name = "astra_v213_breadcrumb";
    scene.add(trailLine);
  }

  function updateTrail(scene) {
    ensureTrail(scene);
    if (!window.THREE || !trailLine) return;
    const recBtn = document.getElementById("astra-v212-rec");
    const repBtn = document.getElementById("astra-v212-rep");
    const isRec = recBtn && recBtn.textContent.indexOf("REC (") === 0;
    const isRep = repBtn && repBtn.textContent === "STOP REP";

    if (isRec) {
      const n = parseInt(recBtn.textContent.replace(/\D/g, ""), 10) || 0;
      if (n < lastCount) trailPts.length = 0;
      lastCount = n;
    }

    if (!isRec && !isRep) return;
    const pose = (window.ASTRA_TELEMETRY && window.ASTRA_TELEMETRY.pose) || { x: 0, z: 0 };
    const last = trailPts.at(-1);
    if (!last || Math.hypot(pose.x - last.x, pose.z - last.z) > 0.04) {
      trailPts.push(new THREE.Vector3(pose.x || 0, 0.08, pose.z || 0));
      if (trailPts.length > 350) trailPts.shift();
      trailLine.geometry.dispose();
      trailLine.geometry = new THREE.BufferGeometry().setFromPoints(trailPts);
    }
  }

  async function pollBattery() {
    const pill = document.getElementById("astra-v213-bat");
    if (!pill) return;
    let pct = null;
    let temp = null;
    try {
      const res = await fetch("http://localhost:8321/api/battery", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        pct = d.percentage;
        temp = d.temperature;
      }
    } catch (e) {}

    if (pct === null && navigator.getBattery) {
      try {
        const b = await navigator.getBattery();
        pct = Math.round(b.level * 100);
      } catch (e) {}
    }

    if (pct !== null) {
      const tStr = temp !== null && temp !== undefined ? " " + Number(temp).toFixed(1) + "C" : "";
      pill.textContent = "BAT:" + pct + "%" + tStr;
      const hot = Number(temp || 0) >= 41 || pct <= 20;
      pill.style.color = hot ? "#ff2a55" : "#00ff99";
      pill.style.borderColor = hot ? "#ff2a55" : "#00ff99";
    }
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v213-bat")) return;
    const pill = document.createElement("span");
    pill.id = "astra-v213-bat";
    pill.textContent = "BAT:--%";
    pill.style.cssText = "border:1px solid #00ff99;color:#00ff99;border-radius:4px;padding:1px 5px;font-size:10px";
    bar.appendChild(pill);
    pollBattery();
  }

  if (window.ASTRA_SCENE_HOOKS && Array.isArray(window.ASTRA_SCENE_HOOKS)) {
    window.ASTRA_SCENE_HOOKS.push(function (scene) {
      updateTrail(scene);
    });
  }

  setInterval(attachUi, 800);
  setInterval(pollBattery, 5000);
})();
