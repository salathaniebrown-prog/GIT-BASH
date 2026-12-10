(function(){
  const consoleBox = document.getElementById("moe-router-console");
  const qEl = document.getElementById("moe-q");
  const outEl = document.getElementById("moe-out");
  if (!consoleBox || !qEl || !outEl) return;

  const micBtn = document.createElement("button");
  micBtn.textContent = "MIC";
  micBtn.style.cssText = "background:#1a002b;color:#ff44aa;border:1px solid #ff44aa;border-radius:4px;padding:3px 6px;font-family:monospace;font-size:10px;font-weight:bold;cursor:pointer;";
  qEl.parentNode.appendChild(micBtn);

  function exec3DCommand(cmd){
    const c = cmd.toLowerCase();
    const cvs = document.getElementById("center-conical-vortex");
    if (c.includes("zoom") && cvs) { cvs.style.transform = "scale(1.35)"; cvs.style.transition = "transform 0.4s ease"; }
    else if (c.includes("reset") && cvs) { cvs.style.transform = "scale(1.0)"; }
    else if (c.includes("boost") || c.includes("vivid")) { document.body.classList.add("oled-vivid"); }
    else if (c.includes("seal")) { fetch("http://localhost:8323/seal?note=" + encodeURIComponent(cmd)).catch(()=>{}); }
  }

  const origSend = document.getElementById("moe-send").onclick;
  document.getElementById("moe-send").onclick = async () => {
    const val = qEl.value.trim();
    if (val) exec3DCommand(val);
    if (origSend) await origSend();
  };

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onstart = () => { micBtn.textContent = "REC..."; micBtn.style.color = "#00ff88"; };
    rec.onend = () => { micBtn.textContent = "MIC"; micBtn.style.color = "#ff44aa"; };
    rec.onresult = (e) => {
      const spoken = e.results[0][0].transcript;
      qEl.value = spoken;
      exec3DCommand(spoken);
      document.getElementById("moe-send").click();
    };
    micBtn.onclick = () => { try { rec.start(); } catch(e) {} };
  } else {
    micBtn.onclick = () => { outEl.textContent = "VOICE: TYPE ZOOM / RESET / BOOST / SEAL"; };
  }
})();