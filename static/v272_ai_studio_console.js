(function () {
  const prev = document.getElementById("astra-aistudio-box");
  if (prev) prev.remove();

  const box = document.createElement("div");
  box.id = "astra-aistudio-box";
  box.style.cssText = Array.of(
    "position:fixed", "bottom:42px", "right:12px", "width:345px",
    "z-index:9998", "background:rgba(4,9,15,0.96)",
    "border:1px solid #00f0ff", "border-radius:5px",
    "font-family:monospace", "font-size:10px", "color:#e2f8ff",
    "box-shadow:0 4px 18px rgba(0,0,0,0.85)"
  ).join(";");

  box.innerHTML = Array.of(
    "<div id='ais-hdr' style='display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:rgba(0,240,255,0.14);border-bottom:1px solid #16384a;cursor:pointer'>",
    "<b style='color:#00f0ff'>ASTRA // AI STUDIO + MCP</b>",
    "<span id='ais-tgl' style='color:#00ff9d'>[OPEN]</span></div>",
    "<div id='ais-body' style='padding:7px'>",
    "<div style='display:flex;gap:3px;margin-bottom:5px;align-items:center'>",
    "<select id='ais-preset' style='flex:1;background:#061520;color:#ffbe0b;border:1px solid #ffbe0b;font-family:monospace;font-size:9px;padding:2px'></select>",
    "<button id='ais-pload' style='background:#071c2b;color:#ffbe0b;border:1px solid #ffbe0b;font-size:9px;padding:2px 5px;cursor:pointer'>LOAD</button>",
    "<button id='ais-psave' style='background:#071c2b;color:#00ff9d;border:1px solid #00ff9d;font-size:9px;padding:2px 5px;cursor:pointer'>SAVE</button>",
    "</div>",
    "<div style='display:flex;gap:4px;margin-bottom:5px;align-items:center'>",
    "<select id='ais-model' style='background:#061520;color:#00ff9d;border:1px solid #00d8ff;font-family:monospace;font-size:9px;padding:2px'>",
    "<option value='gemini-2.5-flash'>gemini-2.5-flash</option>",
    "<option value='gemini-2.5-pro'>gemini-2.5-pro</option>",
    "</select>",
    "<span style='color:#7fd8ff'>T:</span><input id='ais-temp' type='range' min='0' max='1' step='0.1' value='0.7' style='width:58px'>",
    "<span id='ais-tval' style='color:#00ff9d'>0.7</span>",
    "<button id='ais-sys-btn' style='margin-left:auto;background:#071c2b;color:#7fd8ff;border:1px solid #00d8ff;font-size:9px;padding:2px 5px;cursor:pointer'>SYS</button>",
    "</div>",
    "<div style='display:flex;gap:4px;margin-bottom:5px'>",
    "<button data-mcp='git_status' style='flex:1;background:#061f2e;color:#00f0ff;border:1px solid #00d8ff;font-size:9px;padding:2px;cursor:pointer'>MCP:GIT</button>",
    "<button data-mcp='vault_append' style='flex:1;background:#061f2e;color:#00ff9d;border:1px solid #00ff9d;font-size:9px;padding:2px;cursor:pointer'>MCP:VAULT</button>",
    "<button data-mcp='ros2_ping' style='flex:1;background:#061f2e;color:#ffbe0b;border:1px solid #ffbe0b;font-size:9px;padding:2px;cursor:pointer'>MCP:ROS2</button>",
    "</div>",
    "<textarea id='ais-sys' rows='2' style='display:none;width:100%;box-sizing:border-box;background:#03080e;color:#9ee8ff;border:1px solid #1e465c;font-family:monospace;font-size:9px;padding:4px;margin-bottom:5px'>You are ASTRA Spatial Core AI operating in Termux under GOV-V261.1.</textarea>",
    "<div id='ais-log' style='height:125px;overflow-y:auto;background:#02050a;border:1px solid #122a38;padding:5px;margin-bottom:5px;line-height:1.35'>",
    "<div style='color:#6c8899'>AI Studio + MCP JSON-RPC Bridge ready.</div>",
    "</div>",
    "<div style='display:flex;gap:4px'>",
    "<input id='ais-in' type='text' placeholder='Prompt or /mcp note...' style='flex:1;background:#050f18;color:#fff;border:1px solid #00d8ff;font-family:monospace;font-size:10px;padding:4px 6px'>",
    "<button id='ais-run' style='background:#00ff9d;color:#02060c;border:none;font-family:monospace;font-weight:bold;font-size:10px;padding:4px 9px;cursor:pointer'>RUN</button>",
    "</div></div>"
  ).join("");
  document.body.appendChild(box);

  const hdr = document.getElementById("ais-hdr");
  const body = document.getElementById("ais-body");
  const tgl = document.getElementById("ais-tgl");
  const sysBtn = document.getElementById("ais-sys-btn");
  const sysBox = document.getElementById("ais-sys");
  const tempIn = document.getElementById("ais-temp");
  const tempVal = document.getElementById("ais-tval");
  const log = document.getElementById("ais-log");
  const inp = document.getElementById("ais-in");
  const runBtn = document.getElementById("ais-run");
  const pSel = document.getElementById("ais-preset");
  let presetCache = {};

  hdr.onclick = function () {
    const hide = body.style.display !== "none";
    body.style.display = hide ? "none" : "block";
    tgl.textContent = hide ? "[MIN]" : "[OPEN]";
  };
  sysBtn.onclick = function () {
    sysBox.style.display = sysBox.style.display === "none" ? "block" : "none";
  };
  tempIn.oninput = function () { tempVal.textContent = tempIn.value; };

  function appendMsg(role, color, text) {
    const d = document.createElement("div");
    d.style.cssText = "border-bottom:1px solid #0d1d26;padding:3px 0;word-break:break-word";
    d.innerHTML = "<b style='color:" + color + "'>" + role + ":</b> " + String(text).replace(/</g, "&lt;");
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  async function refreshPresets() {
    try {
      const r = await fetch("http://localhost:8321/api/ai_studio_presets?action=list", { cache: "no-store" });
      const d = await r.json();
      presetCache = d.presets || {};
      pSel.innerHTML = Object.keys(presetCache).map(function (k) {
        return "<option value='" + k + "'>" + k + "</option>";
      }).join("");
    } catch (e) {}
  }

  document.getElementById("ais-pload").onclick = function () {
    const p = presetCache[pSel.value];
    if (!p) return;
    document.getElementById("ais-model").value = p.model || "gemini-2.5-flash";
    tempIn.value = p.temp || "0.7";
    tempVal.textContent = tempIn.value;
    sysBox.value = p.sys || "";
    inp.value = p.prompt || "";
    appendMsg("PRESET", "#ffbe0b", "Loaded " + pSel.value);
  };

  document.getElementById("ais-psave").onclick = async function () {
    const name = "PRESET_" + String(Date.now()).slice(-4);
    const q = "action=save&name=" + encodeURIComponent(name) +
      "&model=" + encodeURIComponent(document.getElementById("ais-model").value) +
      "&temp=" + encodeURIComponent(tempIn.value) +
      "&sys=" + encodeURIComponent(sysBox.value) +
      "&prompt=" + encodeURIComponent(inp.value || "Status check");
    await fetch("http://localhost:8321/api/ai_studio_presets?" + q, { cache: "no-store" });
    await refreshPresets();
    pSel.value = name;
    appendMsg("PRESET", "#00ff9d", "Saved " + name);
  };

  Array.of.apply(null, box.querySelectorAll("button[data-mcp]")).forEach(function (btn) {
    btn.onclick = async function () {
      const cmd = btn.getAttribute("data-mcp");
      const arg = inp.value.trim();
      const r = await fetch("http://localhost:8321/api/ai_studio_mcp?cmd=" + encodeURIComponent(cmd) + "&arg=" + encodeURIComponent(arg), { cache: "no-store" });
      const d = await r.json();
      appendMsg("MCP:" + cmd, "#ffbe0b", d.output || "OK");
    };
  });

  async function runPrompt() {
    const p = inp.value.trim();
    if (!p) return;
    const m = document.getElementById("ais-model").value;
    const s = sysBox.value.trim();
    const t = tempIn.value;
    inp.value = "";
    runBtn.textContent = "...";
    appendMsg("USER", "#00f0ff", p);
    try {
      const q = "prompt=" + encodeURIComponent(p) + "&model=" + encodeURIComponent(m) + "&sys=" + encodeURIComponent(s) + "&temp=" + encodeURIComponent(t);
      const r = await fetch("http://localhost:8321/api/ai_studio_chat?" + q, { cache: "no-store" });
      const d = await r.json();
      appendMsg(d.mode || m, "#00ff9d", d.reply || "No response");
    } catch (e) {
      appendMsg("ERR", "#ff3b5c", "Connection error");
    }
    runBtn.textContent = "RUN";
  }

  runBtn.onclick = runPrompt;
  inp.onkeydown = function (e) { if (e.key === "Enter") runPrompt(); };
  refreshPresets();
})();
