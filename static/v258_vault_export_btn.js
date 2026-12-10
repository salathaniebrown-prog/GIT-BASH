(function(){
  const btn = document.createElement("a");
  btn.href = "http://localhost:8323/export-vault";
  btn.download = "forever_vault_export.jsonl";
  btn.textContent = "EXPORT VAULT (.JSONL)";
  btn.style.cssText = "position:fixed;bottom:12px;left:12px;z-index:99999;background:#000000;color:#00ff88;border:1px solid #00ff88;border-radius:5px;padding:5px 10px;font-family:monospace;font-size:11px;font-weight:bold;text-decoration:none;box-shadow:0 0 12px rgba(0,255,136,0.35);";
  document.body.appendChild(btn);
})();