(function () {
  if (window.__ASTRA_V212_ACTIVE) return;
  window.__ASTRA_V212_ACTIVE = true;

  const frames = Array.of();
  let recording = false;
  let replaying = false;
  let repIdx = 0;

  function sampleTick() {
    if (!recording || replaying) return;
    const tel = window.ASTRA_TELEMETRY || {};
    const pose = tel.pose || { x: 0, y: 0, z: 0 };
    const twistEl = document.getElementById("astra-v211-twist");
    frames.push({
      t: Date.now(),
      x: Number(pose.x || 0),
      z: Number(pose.z || 0),
      md: Number(tel.anomaly_score || 0),
      twist: twistEl ? twistEl.textContent : "VX:0.00 AZ:0.00"
    });
    if (frames.length > 600) frames.shift();
    const btn = document.getElementById("astra-v212-rec");
    if (btn) btn.textContent = "REC (" + frames.length + ")";
  }

  async function saveLog(btn) {
    const orig = btn.textContent;
    btn.textContent = "SAVING...";
    try {
      const res = await fetch("http://localhost:8321/api/save?path=astra_blackbox_log.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: frames.length, frames: frames })
      });
      btn.textContent = res.ok ? "LOG SAVED" : "ERR";
    } catch (e) {
      btn.textContent = "ERR";
    }
    setTimeout(function () { btn.textContent = orig; }, 1500);
  }

  function attachUi() {
    const bar = document.getElementById("astra-v190-bar");
    if (!bar || document.getElementById("astra-v212-rec")) return;
    const css = "background:#102232;color:#7cf5ff;border:1px solid #00f0ff;border-radius:4px;padding:2px 6px;font-family:monospace;font-size:10px;cursor:pointer";

    const recBtn = document.createElement("button");
    recBtn.id = "astra-v212-rec";
    recBtn.textContent = "REC: OFF";
    recBtn.style.cssText = css;
    recBtn.onclick = function () {
      recording = !recording;
      if (recording) frames.length = 0;
      recBtn.textContent = recording ? "REC (0)" : "REC: OFF";
      recBtn.style.background = recording ? "#ff2a55" : "#102232";
      recBtn.style.color = recording ? "#ffffff" : "#7cf5ff";
    };

    const repBtn = document.createElement("button");
    repBtn.id = "astra-v212-rep";
    repBtn.textContent = "REPLAY";
    repBtn.style.cssText = css;
    repBtn.onclick = function () {
      if (frames.length === 0) return;
      replaying = !replaying;
      repIdx = 0;
      repBtn.textContent = replaying ? "STOP REP" : "REPLAY";
    };

    const savBtn = document.createElement("button");
    savBtn.id = "astra-v212-sav";
    savBtn.textContent = "SAVE LOG";
    savBtn.style.cssText = css;
    savBtn.onclick = function () { saveLog(savBtn); };

    bar.appendChild(recBtn);
    bar.appendChild(repBtn);
    bar.appendChild(savBtn);
  }

  setInterval(sampleTick, 200);
  setInterval(function () {
    if (!replaying) return;
    if (repIdx >= frames.length) {
      replaying = false;
      const b = document.getElementById("astra-v212-rep");
      if (b) b.textContent = "REPLAY";
      return;
    }
    const f = frames.at(repIdx++);
    window.ASTRA_TELEMETRY = window.ASTRA_TELEMETRY || {};
    window.ASTRA_TELEMETRY.pose = { x: f.x, y: 0, z: f.z };
    window.ASTRA_TELEMETRY.anomaly_score = f.md;
  }, 200);
  setInterval(attachUi, 800);
})();
