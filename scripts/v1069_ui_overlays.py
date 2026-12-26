DECK_JS_1069 = """
(function(){
  if(document.getElementById('v1069-wf15-card')) return;
  const wrap = document.createElement('div');
  wrap.id = 'v1069-wf15-card';
  wrap.style.cssText = 'margin:12px 0;padding:12px;border:1px solid #00f0ff;border-radius:8px;background:rgba(6,16,28,0.92);color:#e0f7fa;font-family:monospace;font-size:12px;';
  wrap.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="color:#00f0ff;">[WF-15] AI PILOT SPATIAL ORCHESTRATOR + FORENSIC LIVE FEED (v1069)</strong>
      <button id="btn-run-wf15" style="background:#00f0ff;color:#04101c;border:none;padding:5px 10px;border-radius:4px;font-weight:bold;cursor:pointer;">RUN WF-15 SNAPSHOT</button>
    </div>
    <div id="wf15-status" style="color:#80deea;margin-bottom:6px;">Ready — 100 Hard-Thinking AI Pilots synced to SQLite WAL</div>
    <div id="forensic-ticker" style="padding:6px;background:#030b14;border-left:3px solid #ff5252;color:#ffb74d;">Polling :8499 Honeypot & :8435 AST/Exit Guard...</div>
  `;
  document.body.appendChild(wrap);
  async function refreshFeed(){
    try{
      const r = await fetch('/api/v1069/forensic_feed').then(x=>x.json());
      const s = r.sources || {};
      document.getElementById('forensic-ticker').textContent =
        `LIVE LEDGER | :8499 Probe Traps: ${s.honeypot_8499||0} | :8435 AST/Exit Alerts: ${s.ast_exit_guard_8435||0} | WF-15 WAL Receipts: ${s.wf15_receipts||0}`;
    }catch(e){}
  }
  document.getElementById('btn-run-wf15').onclick = async ()=>{
    const st = document.getElementById('wf15-status');
    st.textContent = 'Executing WF-15 Bridge Snapshot...';
    const res = await fetch('/api/v1069/wf15').then(x=>x.json());
    st.textContent = `VERIFIED WAL | SHA-256: ${res.receipt_sha256.slice(0,24)}... | Layers: ${res.layers} | Pilots: ${res.pilots}`;
    refreshFeed();
  };
  refreshFeed(); setInterval(refreshFeed, 5000);
})();
"""

MESH_JS_1069 = """
(function(){
  if(document.getElementById('v1069-mesh-hud')) return;
  const cvs = document.createElement('canvas');
  cvs.id = 'v1069-mesh-hud';
  cvs.width = 320; cvs.height = 175;
  cvs.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:9999;border:1px solid #00f0ff;border-radius:8px;background:rgba(4,12,24,0.86);pointer-events:none;';
  document.body.appendChild(cvs);
  const ctx = cvs.getContext('2d');
  let angle = 0, layers = [];
  async function pullNodes(){
    try{
      const d = await fetch('/api/v1069/spatial_nodes').then(x=>x.json());
      if(d.layers) layers = d.layers;
    }catch(e){}
  }
  function draw(){
    ctx.clearRect(0,0,320,175);
    ctx.fillStyle = '#00f0ff'; ctx.font = 'bold 11px monospace';
    ctx.fillText('v1069 LIVE 3D TELEMETRY BRIDGE (:8366->:8321)', 10, 16);
    angle += 0.025;
    const cx = 160, cy = 96;
    layers.forEach((l, i)=>{
      const a = angle + (i * Math.PI / 2);
      const x = cx + Math.cos(a) * 95 + (l.pos[0]*4);
      const y = cy + Math.sin(a) * 34 + (l.pos[2]*3);
      ctx.strokeStyle = 'rgba(0,240,255,0.35)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = l.status === 'UP' ? '#00e676' : '#ffab00';
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#e0f7fa'; ctx.font = '10px monospace';
      ctx.fillText(`${l.layer} [${l.status}]`, x - 42, y - 9);
    });
    requestAnimationFrame(draw);
  }
  pullNodes(); setInterval(pullNodes, 4000); draw();
})();
"""

VDC_JS_1069 = """
(function(){
  if(document.getElementById('v1069-vdc-bar')) return;
  const twin = new URLSearchParams(window.location.search).get('twin') || 'alpha';
  const isBeta = twin.toLowerCase() === 'beta';
  const accent = isBeta ? '#ffab00' : '#00e676';
  const label = isBeta ? 'DC-BETA (PIEDMONT-EAST)' : 'DC-ALPHA (GREENSBORO-WEST)';
  const bar = document.createElement('div');
  bar.id = 'v1069-vdc-bar';
  bar.style.cssText = `margin:10px 14px;padding:10px 14px;border:1px solid ${accent};border-radius:8px;background:rgba(5,14,26,0.92);color:#e0f7fa;font-family:monospace;font-size:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;`;
  bar.innerHTML = `
    <div><strong style="color:${accent};">[v1069 TWIN MESH] ${label}</strong> <span id="vdc-1069-metrics">Syncing :8366/:8321/:8090...</span></div>
    <div style="display:flex;gap:8px;">
      <a href="/?twin=${isBeta ? 'alpha' : 'beta'}" style="color:${accent};border:1px solid ${accent};padding:3px 8px;border-radius:4px;text-decoration:none;">SWITCH TO ${isBeta ? 'ALPHA' : 'BETA'}</a>
      <button id="vdc-1069-snap" style="background:${accent};color:#04101c;border:none;padding:4px 9px;border-radius:4px;font-weight:bold;cursor:pointer;">SYNC TWIN WAL</button>
    </div>
  `;
  document.body.prepend(bar);
  async function syncVdc(){
    try{
      const [b, f] = await Promise.all([
        fetch('http://localhost:8366/api/v1069/telemetry_bridge').then(r=>r.json()),
        fetch('http://localhost:8366/api/v1069/forensic_feed').then(r=>r.json())
      ]);
      const s = f.sources || {};
      document.getElementById('vdc-1069-metrics').textContent =
        `| Layers: ${b.layers.length} | Traps(:8499): ${s.honeypot_8499||0} | Guard(:8435): ${s.ast_exit_guard_8435||0} | SHA: ${b.receipt_sha256.slice(0,14)}...`;
    }catch(e){}
  }
  document.getElementById('vdc-1069-snap').onclick = async ()=>{
    await fetch('http://localhost:8366/api/v1069/wf15');
    syncVdc();
  };
  syncVdc(); setInterval(syncVdc, 4500);
})();
"""

VDC_JS_1069 += '''
(function(){
  const bar = document.getElementById('v1069-vdc-bar');
  if(!bar || document.getElementById('vdc-1069-mig')) return;
  const twin = new URLSearchParams(window.location.search).get('twin') || 'alpha';
  const btn = document.createElement('button');
  btn.id = 'vdc-1069-mig';
  btn.textContent = 'MIG XID QUARANTINE';
  btn.style.cssText = 'background:#ff5252;color:#fff;border:none;padding:4px 9px;border-radius:4px;font-weight:bold;cursor:pointer;';
  btn.onclick = async ()=>{
    const r = await fetch('http://localhost:8366/api/v1069/mig_quarantine?twin=' + encodeURIComponent(twin)).then(x=>x.json());
    document.getElementById('vdc-1069-metrics').textContent =
      `| QUARANTINED ${r.slice} (XID ${r.xid}) -> ${r.failover_twin} | Total: ${r.total_events} | SHA: ${r.receipt_sha256.slice(0,12)}...`;
  };
  bar.lastElementChild.appendChild(btn);
})();
'''

DECK_JS_1069 += '''
(function(){
  const card = document.getElementById('v1069-wf15-card');
  if(!card || document.getElementById('v1071-think-box')) return;
  const box = document.createElement('div');
  box.id = 'v1071-think-box';
  box.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed #00f0ff;display:flex;gap:6px;flex-wrap:wrap;';
  box.innerHTML = `
    <input id="v1071-q" placeholder="Ask Hard-Thinking AI Pilot (:8085 RAM-Guarded)..." style="flex:1;min-width:200px;background:#030b14;color:#e0f7fa;border:1px solid #00f0ff;padding:5px 8px;border-radius:4px;font-family:monospace;"/>
    <button id="v1071-ask" style="background:#00e676;color:#04101c;border:none;padding:5px 10px;border-radius:4px;font-weight:bold;cursor:pointer;">THINK</button>
    <div id="v1071-out" style="width:100%;color:#a7ffeb;margin-top:4px;white-space:pre-wrap;"></div>
  `;
  card.appendChild(box);
  document.getElementById('v1071-ask').onclick = async ()=>{
    const out = document.getElementById('v1071-out');
    const q = document.getElementById('v1071-q').value || 'Audit cluster health';
    out.textContent = 'Hard-Thinking Pilot reasoning (RAM-guarded)...';
    const r = await fetch('/api/v1071/think?q=' + encodeURIComponent(q)).then(x=>x.json());
    out.textContent = `[${r.engine} | Free RAM: ${r.free_ram_mb}MB | SHA: ${r.receipt_sha256.slice(0,12)}]\n${r.answer}`;
  };
})();
'''

VDC_JS_1069 += "\n(function(){if(document.getElementById('v1082-conn-pill'))return;const p=document.createElement('span');p.id='v1082-conn-pill';p.style.cssText='padding:3px 8px;border-radius:4px;background:#00e676;color:#04101c;font-weight:bold;';p.textContent='MESH: CONNECTING...';const bar=document.getElementById('v1069-vdc-bar');if(bar)bar.firstElementChild.appendChild(p);async function chk(){try{const b=window.location.protocol+'//'+window.location.hostname+':8366';const r=await fetch(b+'/api/v1082/mesh/connections').then(x=>x.json());p.textContent='MESH: '+r.connected+'/'+r.total+' LINKS ('+r.mesh_health_pct+'%)';p.style.background=r.connected===r.total?'#00e676':'#ffab00';}catch(e){p.textContent='MESH: RECONNECTING...';p.style.background='#ff5252';}}chk();setInterval(chk,4000);})();\n"

VDC_JS_1069 += "\n(function(){if(document.getElementById('v1083-sse-badge'))return;const b=document.createElement('span');b.id='v1083-sse-badge';b.style.cssText='margin-left:6px;padding:3px 8px;border-radius:4px;background:#7c4dff;color:#fff;font-weight:bold;';b.textContent='SSE PUSH: CONNECTING...';const bar=document.getElementById('v1069-vdc-bar');if(bar)bar.firstElementChild.appendChild(b);function startSse(){const base=window.location.protocol+'//'+window.location.hostname+':8366';const es=new EventSource(base+'/api/v1083/stream');es.onmessage=(ev)=>{const d=JSON.parse(ev.data);b.textContent='SSE LIVE | Tunnels: '+d.tunnels_healthy+' | Nodes: '+d.ad_nodes+' | Settled: $'+d.settled_usd;};es.onerror=()=>{es.close();b.textContent='SSE: RE-SYNCING...';setTimeout(startSse,2000);};}startSse();})();\n"

DECK_JS_1069 += "\n(function(){if(document.getElementById('v1085-inv-btn'))return;const card=document.getElementById('v1079-depin-card');if(!card)return;const btn=document.createElement('button');btn.id='v1085-inv-btn';btn.textContent='ISSUE USDC INVOICE';btn.style.cssText='background:#00e5ff;color:#03140c;border:none;padding:4px 9px;border-radius:4px;font-weight:bold;cursor:pointer;';btn.onclick=async()=>{const r=await fetch('/api/v1085/invoice?hours=10&rate=2.45&chain=BASE&token=USDC').then(x=>x.json());document.getElementById('depin-1079-meta').textContent='INVOICE '+r.invoice_id+': $'+r.usd_due+' '+r.token+' ('+r.chain+') -> '+r.pay_to_wallet;};card.firstElementChild.lastElementChild.appendChild(btn);})();\n"

DECK_JS_1069 += "\n(function(){if(document.getElementById('v1086-match-btn'))return;const card=document.getElementById('v1079-depin-card');if(!card)return;const btn=document.createElement('button');btn.id='v1086-match-btn';btn.textContent='MATCH ON-CHAIN TX';btn.style.cssText='background:#b388ff;color:#03140c;border:none;padding:4px 9px;border-radius:4px;font-weight:bold;cursor:pointer;';btn.onclick=async()=>{const r=await fetch('/api/v1086/invoices/match').then(x=>x.json());document.getElementById('depin-1079-meta').textContent='v1086 MATCHER | Newly Settled: '+r.newly_settled+' | Paid On-Chain: '+r.total_paid_onchain+' | Open: '+r.open_invoices;};card.firstElementChild.lastElementChild.appendChild(btn);})();\n"
