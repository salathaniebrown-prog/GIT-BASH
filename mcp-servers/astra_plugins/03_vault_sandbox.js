;(function(){
  if (window.__P03) return; window.__P03 = true;
  window.__VAULT_FILE = null;
  async function loadList(sel) {
    try {
      const d = await (await fetch('/api/vault/list')).json();
      if (!d.ok) return;
      const cur = sel.value;
      sel.innerHTML = '<option value="">VAULT (' + d.count + ')...</option>';
      d.files.forEach(f => { const o = document.createElement('option'); o.value = o.textContent = f; sel.appendChild(o); });
      if (cur && d.files.includes(cur)) sel.value = cur;
    } catch (e) {}
  }
  setInterval(() => {
    const box = Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('DIGITAL TWIN // MISSION SANDBOX'));
    if (!box || !box.parentElement || document.getElementById('v-wrap')) return;
    const w = document.createElement('div'); w.id = 'v-wrap';
    w.style.cssText = 'margin-top:6px;padding:6px;border:1px solid #00f0ff;background:rgba(0,18,36,0.94);color:#00ffcc;font:10px monospace;';
    w.innerHTML = '<div style="display:flex;gap:4px;margin-bottom:4px;"><span id="v-tit" style="flex:1;overflow:hidden;text-overflow:ellipsis;">VAULT READY</span><button id="v-new">+NEW</button><button id="v-ed">EDIT</button><button id="v-sv" style="display:none;">SAVE</button></div><select id="v-sel" style="width:100%;margin-bottom:4px;background:#001829;color:#00ffcc;border:1px solid #00f0ff;"></select><textarea id="v-txt" rows="4" readonly style="width:100%;box-sizing:border-box;background:#000a16;color:#a8ffef;border:1px solid #00f0ff;font:10px monospace;"></textarea>';
    box.parentElement.appendChild(w);
    const sel = document.getElementById('v-sel'), txt = document.getElementById('v-txt'), tit = document.getElementById('v-tit'), sv = document.getElementById('v-sv');
    loadList(sel);
    sel.onchange = async () => {
      if (!sel.value) return;
      const d = await (await fetch('/api/vault?q=' + encodeURIComponent(sel.value))).json();
      if (d.ok) { window.__VAULT_FILE = d.file; txt.readOnly = true; sv.style.display = 'none'; txt.value = typeof d.data === 'string' ? d.data : JSON.stringify(d.data, null, 2); tit.textContent = d.file; }
    };
    document.getElementById('v-new').onclick = () => {
      const fn = (prompt('Filename:', 'node_' + Math.floor(Date.now()/1000) + '.json') || '').trim();
      if (!fn) return;
      window.__VAULT_FILE = fn.endsWith('.json') ? fn : fn + '.json';
      txt.value = JSON.stringify({ file: window.__VAULT_FILE, zone: 'GREENSBORO_NOC', status: 'ACTIVE' }, null, 2);
      txt.readOnly = false; sv.style.display = 'inline-block'; tit.textContent = 'DRAFT: ' + window.__VAULT_FILE;
    };
    document.getElementById('v-ed').onclick = () => { if (window.__VAULT_FILE) { txt.readOnly = false; sv.style.display = 'inline-block'; } };
    sv.onclick = async () => {
      const r = await (await fetch('/api/vault/save', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ file: window.__VAULT_FILE, content: txt.value }) })).json();
      if (r.ok) { txt.readOnly = true; sv.style.display = 'none'; tit.textContent = 'SAVED [' + r.sha256 + ']'; loadList(sel); }
    };
  }, 1000);
})();
