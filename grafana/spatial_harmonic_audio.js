(function(){
  if (window.__ASTRA_SPATIAL_AUDIO) return;
  window.__ASTRA_SPATIAL_AUDIO = true;

  let ctx = null, oscMain = null, oscSat = null, oscPlu = null, gainMaster = null, analyser = null;

  function bootAudio(){
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    gainMaster = ctx.createGain();
    gainMaster.gain.value = 0.045;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    gainMaster.connect(analyser);
    analyser.connect(ctx.destination);

    const panCenter = ctx.createStereoPanner();
    panCenter.pan.value = 0.0;
    panCenter.connect(gainMaster);

    const panSat = ctx.createStereoPanner();
    panSat.pan.value = -0.78;
    panSat.connect(gainMaster);

    const panPlu = ctx.createStereoPanner();
    panPlu.pan.value = 0.78;
    panPlu.connect(gainMaster);

    oscMain = ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.value = 174.0;
    oscMain.connect(panCenter);
    oscMain.start();

    oscSat = ctx.createOscillator();
    oscSat.type = 'triangle';
    oscSat.frequency.value = 54.5;
    oscSat.connect(panSat);
    oscSat.start();

    oscPlu = ctx.createOscillator();
    oscPlu.type = 'sine';
    oscPlu.frequency.value = 43.2;
    oscPlu.connect(panPlu);
    oscPlu.start();
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, bootAudio, { once: false, passive: true })
  );

  function drawScope(){
    const hc = document.getElementById('astra-sys-health-card');
    if (hc && !document.getElementById('astra-lissajous-cv')) {
      const cv = document.createElement('canvas');
      cv.id = 'astra-lissajous-cv';
      cv.width = 210;
      cv.height = 36;
      cv.style.cssText = 'display:block;margin-top:4px;background:#02090e;border:1px solid #164e63;width:100%;height:36px;';
      hc.appendChild(cv);
    }
    const cv = document.getElementById('astra-lissajous-cv');
    if (cv) {
      const g = cv.getContext('2d');
      g.fillStyle = 'rgba(2,9,14,0.35)';
      g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = '#00f0ff';
      g.lineWidth = 1.2;
      g.beginPath();
      const buf = new Uint8Array(analyser ? analyser.frequencyBinCount : 64);
      if (analyser) analyser.getByteTimeDomainData(buf);
      const t = performance.now() * 0.004;
      for (let i = 0; i < buf.length; i++) {
        const x = (i / (buf.length - 1)) * cv.width;
        const norm = analyser ? ((buf[i] - 128) / 128.0) : (0.45 * Math.sin(t + i * 0.25) * Math.cos(t * 0.6 + i * 0.11));
        const y = (cv.height * 0.5) + norm * (cv.height * 0.42);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    requestAnimationFrame(drawScope);
  }

  async function modulateHarmonics(){
    try {
      const r = await fetch('http://localhost:8355/api/system/health');
      const h = await r.json();
      const hf = h.harmonic_field || {};
      if (ctx && ctx.state === 'running' && hf.carrier_hz) {
        const now = ctx.currentTime;
        oscMain.frequency.setTargetAtTime(Number(hf.carrier_hz), now, 0.25);
        oscSat.frequency.setTargetAtTime(Math.max(36.0, Number(hf.saturn_sub_hz) * 3.0), now, 0.25);
        oscPlu.frequency.setTargetAtTime(Math.max(32.0, Number(hf.pluto_sub_hz) * 8.0), now, 0.25);
      }
    } catch(e) {}
  }

  setInterval(modulateHarmonics, 3000);
  requestAnimationFrame(drawScope);
})();
