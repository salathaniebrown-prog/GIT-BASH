(function(){
  if(window.__V545__) return; window.__V545__ = true;

  // Live state synced with /static/v544_hyperscale_dc.json
  let dc = {
    ai_models: {
      autoencoder: {encoder_dim:'1.2B->4096', decoder_mse:0.0014, compression_x:384},
      diffusion: {steps:50, sampler:'DPM++2M-Karras', latents:'128x128x16'},
      transformers: {ctx:'128K', experts:7, tok_s:1680}
    },
    racks: {
      training_h100: {gpus:16, compute_tray:'ACTIVE', io_tray:'DUPLEX_OK', switch_tbps:1.6, switch_ram_tb:1.0},
      inference: {llm_replicas:64, p99_ms:21.4},
      total_racks: 1240
    },
    storage: {pool_pb:24.0, used_pb:22.84, redundancy:'EC-16+4_TRIPLE_SITE'},
    power: {solar_mw:16.8, diesel_gens:20, cutover_s:90, rack_bbu:'100%_CHARGED'},
    cooling: {perimeter_vents:'OPEN_100%', honeycomb_evap:'WATER_FLOW_ACTIVE', delta_c:11.4},
    network: {mini_cluster_servers:320, bdf_backbone:'ONLINE', wan_entries:4, trunk_strands:3000},
    rds_pod: {status:'MAX_DENSITY_ONLINE', servers:2400, cooling:'COMPACT_EVAP_LOOP'}
  };

  async function pullDC(){
    try{
      const r = await fetch('/static/v544_hyperscale_dc.json?t=' + Date.now());
      if(r.ok) dc = await r.json();
    }catch(e){}
  }
  pullDC(); setInterval(pullDC, 4000);

  // Interactive 90s Diesel Generator Failover State Machine
  let failover = {active:false, sec:90, phase:'GRID + SOLAR NORMAL'};
  setInterval(() => {
    if(!failover.active) return;
    failover.sec = Math.max(0, failover.sec - 1);
    if(failover.sec > 60) failover.phase = 'GRID LOSS -> RACK BBU RIDE-THRU (' + failover.sec + 's)';
    else if(failover.sec > 15) failover.phase = '20x DIESEL SPIN-UP & SYNC (' + failover.sec + 's)';
    else if(failover.sec > 0) failover.phase = 'ATS LOAD TRANSFER (' + failover.sec + 's)';
    else { failover.phase = '20x DIESEL ONLINE [100% LOAD]'; failover.active = false; }
  }, 250);

  // Masterpiece Live Telemetry HUD Overlay (Feeds real JSON into Zone Panels + Visual Particles)
  const cv = document.createElement('canvas');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',pointerEvents:'none',zIndex:'9'});
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  let t = 0;

  function renderMasterpiece(){
    const hall = document.getElementById('v540-dc-canvas');
    cv.width = innerWidth; cv.height = innerHeight;
    cx.clearRect(0, 0, cv.width, cv.height);
    if(hall && hall.style.display === 'none'){ requestAnimationFrame(renderMasterpiece); return; }

    const w = cv.width, h = cv.height, x0 = w * 0.5, y0 = h * 0.47;

    // 1. Live Autoencoder Compression -> Latent -> Reconstruction Particle Bridge (Top Center)
    const bx = x0 - 135, by = 56;
    cx.fillStyle = 'rgba(4, 15, 25, 0.86)';
    cx.strokeStyle = failover.sec < 90 && failover.sec > 0 ? '#f43f5e' : '#a78bfa';
    cx.lineWidth = 1.2;
    cx.fillRect(bx, by, 270, 38);
    cx.strokeRect(bx, by, 270, 38);
    cx.font = 'bold 8.5px monospace'; cx.fillStyle = '#ddd6fe';
    cx.fillText('AE: ' + dc.ai_models.autoencoder.encoder_dim + ' (' + dc.ai_models.autoencoder.compression_x + 'x) | MSE:' + dc.ai_models.autoencoder.decoder_mse, bx + 7, by + 13);
    cx.fillStyle = failover.sec < 90 && failover.sec > 0 ? '#fda4af' : '#4ade80';
    cx.fillText('PWR: ' + failover.phase + ' | ' + dc.storage.used_pb + '/24PB', bx + 7, by + 28);

    // 2. Live Telemetry Strip right below Zone Cutaway Box
    const sy = y0 + 160;
    cx.fillStyle = 'rgba(3, 13, 22, 0.92)';
    cx.strokeStyle = '#38bdf8';
    cx.fillRect(x0 - 145, sy, 290, 36);
    cx.strokeRect(x0 - 145, sy, 290, 36);
    cx.font = '8.5px monospace'; cx.fillStyle = '#7dd3fc';
    cx.fillText('16xH100 SW:' + dc.racks.training_h100.switch_tbps + 'Tb/1TB | LLM:' + dc.ai_models.transformers.tok_s + ' tok/s', x0 - 138, sy + 13);
    cx.fillStyle = '#fde047';
    cx.fillText('SOLAR:' + dc.power.solar_mw + 'MW | 20xDIESEL | ' + dc.network.trunk_strands + '-STRAND FIBER', x0 - 138, sy + 27);

    t += 0.03;
    requestAnimationFrame(renderMasterpiece);
  }
  renderMasterpiece();

  // 3. Add GRID FAILOVER (90s) & LLM INFER buttons to Bottom Dock
  const dock = document.getElementById('astra-v509-dock');
  const box = dock ? dock.firstElementChild : null;
  if(box && !document.getElementById('dk-failover-90')){
    const fb = document.createElement('button');
    fb.id = 'dk-failover-90'; fb.className = 'astra-btn';
    fb.style.borderColor = '#f43f5e'; fb.style.color = '#fda4af';
    fb.textContent = 'GRID TEST (90s)';
    fb.onclick = () => {
      failover.sec = 90;
      failover.active = true;
      failover.phase = 'GRID CUT -> RACK BBU ACTIVE (90s)';
      const hall = document.getElementById('v540-dc-canvas');
      if(hall) hall.style.display = 'block';
    };
    box.appendChild(fb);

    const ib = document.createElement('button');
    ib.id = 'dk-llm-infer'; ib.className = 'astra-btn';
    ib.style.borderColor = '#4ade80'; ib.style.color = '#86efac';
    ib.textContent = 'LLM INFER';
    ib.onclick = async () => {
      ib.textContent = 'INFERRING...';
      try{
        const r = await fetch('http://localhost:8310/rpc', {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:'rpc.list_tools',params:{prompt:'hyperscale_inference'}})
        });
        const out = document.getElementById('astra-moe-out');
        if(out) out.textContent = r.ok ? 'LLM OUT: ' + dc.ai_models.transformers.tok_s + ' tok/s [16xH100 OK]' : 'INFER QUEUED';
      }catch(e){}
      ib.textContent = 'INFERRED!';
      setTimeout(() => ib.textContent = 'LLM INFER', 1200);
    };
    box.appendChild(ib);
  }
})();
