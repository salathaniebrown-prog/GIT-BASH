(function(){
  if (window.__ASTRA_V360__) return;
  window.__ASTRA_V360__ = true;
  const LT = String.fromCharCode(60), GT = String.fromCharCode(62);

  const bar = document.createElement('div');
  bar.id = 'astra-v360-live-bar';
  bar.style.cssText = 'position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:9997;width:92vw;max-width:450px;background:rgba(5,14,28,0.92);border:1px solid #00f0ffaa;border-radius:8px;padding:4px 7px;font-family:monospace;font-size:9px;color:#e6f9ff;box-shadow:0 0 16px rgba(0,240,255,0.25);';
  bar.innerHTML = [
    LT+'div style="display:flex;align-items:center;gap:4px;"'+GT,
      LT+'span style="color:#00f0ff;font-weight:bold;white-space:nowrap;"'+GT+'CMD&gt;'+LT+'/span'+GT,
      LT+'input id="v360-inp" type="text" placeholder="Type live command, NORAD/ISS, or AI prompt..." style="flex:1;min-width:0;background:#07182c;border:1px solid #00f0ff66;color:#ffffff;padding:3px 6px;border-radius:4px;font-family:monospace;font-size:9.5px;outline:none;"/'+GT,
      LT+'button id="v360-go" style="background:#00f0ff33;border:1px solid #00f0ff;color:#7ef9ff;padding:3px 8px;border-radius:4px;font-weight:bold;cursor:pointer;"'+GT+'EXEC'+LT+'/button'+GT,
    LT+'/div'+GT,
    LT+'div style="display:flex;align-items:center;justify-content:space-between;margin-top:3px;gap:4px;"'+GT,
      LT+'div id="v360-res" style="color:#50fa7b;font-size:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;"'+GT+'LIVE BAR READY // WAL + QUAD-BRAIN LINKED'+LT+'/div'+GT,
      LT+'div style="display:flex;gap:3px;"'+GT,
        LT+'button class="v360-chip" data-q="ISS 25544" style="background:#0d2b3e;border:1px solid #00f0ff66;color:#8be9fd;font-size:7.5px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'ISS'+LT+'/button'+GT,
        LT+'button class="v360-chip" data-q="405B NF4" style="background:#0d2b3e;border:1px solid #bd93f966;color:#e0c3fc;font-size:7.5px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'405B'+LT+'/button'+GT,
        LT+'button class="v360-chip" data-q="ROS2 IK" style="background:#0d2b3e;border:1px solid #50fa7b66;color:#50fa7b;font-size:7.5px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'IK'+LT+'/button'+GT,
        LT+'button class="v360-chip" data-q="VCF L1" style="background:#0d2b3e;border:1px solid #ffd28066;color:#ffd280;font-size:7.5px;padding:1px 4px;border-radius:3px;cursor:pointer;"'+GT+'VCF'+LT+'/button'+GT,
      LT+'/div'+GT,
    LT+'/div'+GT
  ].join('');
  document.body.appendChild(bar);

  const inp = document.getElementById('v360-inp');
  const resEl = document.getElementById('v360-res');

  async function runCmd(raw) {
    const q = (raw !== undefined ? raw : inp.value).trim();
    if (!q) return;
    if (raw === undefined) inp.value = '';
    resEl.style.color = '#ffd280';
    resEl.textContent = 'EXEC -> ' + q + ' ...';
    window.__V343_LAST_EXEC__ = 'v360:' + q.slice(0, 18);
    const d = await fetch('/api/v360/cmd?q=' + encodeURIComponent(q)).then(r => r.json()).catch(() => null);
    if (d && d.ok) {
      resEl.style.color = '#50fa7b';
      resEl.textContent = '[' + d.sig + '] ' + d.reply;
      if (d.act === 'ik_lock' && document.getElementById('v354-lck')) document.getElementById('v354-lck').click();
      if (d.act === 'vcf_boost' && document.getElementById('v353-bst')) document.getElementById('v353-bst').click();
      if (d.act === 'nf4_amp' && document.getElementById('v355-amp')) document.getElementById('v355-amp').click();
    } else {
      resEl.style.color = '#ff6b8b';
      resEl.textContent = 'Bridge busy — retry.';
    }
  }

  document.getElementById('v360-go').onclick = () => runCmd();
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') runCmd(); });
  bar.querySelectorAll('.v360-chip').forEach(btn => {
    btn.onclick = () => runCmd(btn.getAttribute('data-q'));
  });
})();