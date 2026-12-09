(function () {
  if (window.__ASTRA_V177_ACTIVE) return;
  window.__ASTRA_V177_ACTIVE = true;

  let recording = false;
  let recordedSteps = Array.of("G1", "TWIST", "USD", "SEAL");

  function mountMacroControls() {
    const hud = document.getElementById("astra-v171-cockpit");
    if (!hud || document.getElementById("v177-macro-bar")) return;

    const bar = document.createElement("div");
    bar.id = "v177-macro-bar";
    bar.style.cssText = "margin-top:4px;padding-top:4px;border-top:1px solid rgba(0,229,255,0.28);display:flex;justify-content:space-between;align-items:center;gap:4px;font:8.5px monospace;color:#ffdca8;";

    const seqLbl = document.createElement("span");
    seqLbl.id = "v177-seq-lbl";
    seqLbl.textContent = "MACRO: " + recordedSteps.join("->");

    const btns = document.createElement("span");
    const recBtn = document.createElement("button");
    recBtn.textContent = "REC";
    recBtn.style.cssText = "background:#2b0909;color:#ff9494;border:1px solid #ff5252;font:8px monospace;padding:1px 5px;border-radius:3px;margin-right:3px;";

    const playBtn = document.createElement("button");
    playBtn.textContent = "PLAY";
    playBtn.style.cssText = "background:#04291d;color:#6bffb8;border:1px solid #00ffa6;font:8px monospace;padding:1px 5px;border-radius:3px;";

    btns.appendChild(recBtn);
    btns.appendChild(playBtn);
    bar.appendChild(seqLbl);
    bar.appendChild(btns);
    hud.appendChild(bar);

    recBtn.addEventListener("click", async function () {
      recording = !recording;
      if (recording) {
        recordedSteps = Array.of();
        recBtn.textContent = "STOP";
        recBtn.style.background = "#7a1111";
        seqLbl.textContent = "REC // TAP BUTTONS...";
      } else {
        recBtn.textContent = "REC";
        recBtn.style.background = "#2b0909";
        if (recordedSteps.length === 0) {
          recordedSteps = Array.of("G1", "TWIST", "USD", "SEAL");
        }
        seqLbl.textContent = "MACRO: " + recordedSteps.join("->");
        await fetch("http://localhost:8321/api/mission_macro?steps=" + encodeURIComponent(recordedSteps.join(","))).catch(function () {});
      }
    });

    playBtn.addEventListener("click", async function () {
      if (recording) return;
      playBtn.textContent = "RUN...";
      for (let i = 0; i < recordedSteps.length; i++) {
        const stepName = recordedSteps.at(i);
        seqLbl.textContent = "STEP " + (i + 1) + "/" + recordedSteps.length + ": " + stepName;
        const allBtns = Array.from(hud.querySelectorAll("button"));
        for (let j = 0; j < allBtns.length; j++) {
          const b = allBtns.at(j);
          if (b && (b.textContent || "").trim() === stepName) {
            b.click();
            break;
          }
        }
        await new Promise(function (r) { setTimeout(r, 850); });
      }
      seqLbl.textContent = "DONE: " + recordedSteps.join("->");
      playBtn.textContent = "PLAY";
    });

    hud.addEventListener("click", function (ev) {
      if (!recording) return;
      const t = ev.target;
      if (!t || t.tagName !== "BUTTON") return;
      const lbl = (t.textContent || "").trim();
      const allowed = Array.of("NODES", "TWIST", "COLCON", "SEAL", "G1", "H1", "USD");
      if (allowed.includes(lbl)) {
        recordedSteps.push(lbl);
        seqLbl.textContent = "REC: " + recordedSteps.join("->");
      }
    });
  }

  async function initMacro() {
    mountMacroControls();
    try {
      const res = await fetch("http://localhost:8321/api/mission_macro");
      const d = await res.json();
      if (d.steps && d.steps.length > 0) {
        recordedSteps = d.steps;
        const lbl = document.getElementById("v177-seq-lbl");
        if (lbl) lbl.textContent = "MACRO: " + recordedSteps.join("->");
      }
    } catch (e) {}
  }

  setInterval(mountMacroControls, 1000);
  initMacro();
})();
