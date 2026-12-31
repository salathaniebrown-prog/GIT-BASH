(function() {
  const old = document.getElementById("astra-ai-hub");
  if (old) old.remove();
  const box = document.createElement("div");
  box.id = "astra-ai-hub";
  box.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:9999;background:rgba(10,12,24,0.95);border:1px solid #b56bff;color:#f0e6ff;font:11px monospace;padding:8px;border-radius:4px;width:330px;";
  box.innerHTML = "<div style='color:#d49eff;font-weight:bold;margin-bottom:4px'>ELITE AI COUNCIL (:8365)</div>" +
    "<div style='display:flex;gap:4px;margin-bottom:4px'><select id='ai-sel' style='background:#161b33;color:#7ef9ff;border:1px solid #4a3b7c;font:11px monospace'>" +
    "<option value='council'>COUNCIL</option><option value='gemini'>GEMINI</option><option value='openai'>OPENAI</option><option value='anthropic'>CLAUDE</option><option value='groq'>GROQ</option></select>" +
    "<button id='ai-go' style='background:#6d28d9;color:#fff;border:none;font:bold 11px monospace;padding:2px 8px'>RUN</button></div>" +
    "<input id='ai-q' placeholder='Prompt + live :8355/:8360...' style='width:96%;background:#0d1021;color:#fff;border:1px solid #4a3b7c;font:11px monospace;padding:3px;margin-bottom:4px'/>" +
    "<div id='ai-res' style='max-height:110px;overflow-y:auto;background:#070913;padding:4px;white-space:pre-wrap;font-size:10px'>Ready.</div>";
  document.body.appendChild(box);
  document.getElementById("ai-go").onclick = async function() {
    const r = document.getElementById("ai-sel").value;
    const q = encodeURIComponent(document.getElementById("ai-q").value || "Status check");
    const out = document.getElementById("ai-res");
    out.textContent = "Querying...";
    const d = await (await fetch("http://localhost:8365/api/ai/" + r + "?q=" + q)).json();
    out.textContent = d.council ? Object.keys(d.council).map(k => "[" + k.toUpperCase() + "] " + (d.council[k].reply || d.council[k].error)).join("\n\n") : (d.reply || d.error);
  };
})();
