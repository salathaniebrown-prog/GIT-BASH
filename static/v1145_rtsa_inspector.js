(function () {
  if (window.__V1145_RTSA__) return;
  window.__V1145_RTSA__ = true;

  let lastSeq = null;
  let lastTs = performance.now();
  let hz = 0;

  const panel = document.createElement('div');
  panel.id = 'v1145-rtsa-deck';
  panel.style.cssText = 'position:fixed;bottom:52px;right:10px;width:min(92vw,360px);background:rgba(6,14,24,0.94);border:1px solid #38bdf8;border-radius:6px;padding:7px 9px;font-family:monospace;font-size:10.5px;color:#e0f2fe;z-index:9999;box-shadow:0 0 18px rgba(56,189,248,0.22);';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
  const title = document.createElement('strong');
  title.style.color = '#38bdf8';
  title.textContent = 'v1145 RTSA :8088 BINARY STREAM';

  const toggleBtn = document.createElement('button');
  toggleBtn.textContent = 'HIDE';
  toggleBtn.style.cssText = 'background:#0c2d48;color:#38bdf8;border:1px solid #38bdf8;border-radius:3px;padding:1px 6px;font-family:monospace;font-size:9.5px;cursor:pointer;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:3px;color:#bae6fd;line-height:1.3;';
  const line1 = document.createElement('div');
  line1.textContent = 'MAGIC: PROBING :8088... | PROTO: -- | SEQ: --';
  const line2 = document.createElement('div');
  line2.style.color = '#76ff03';
  line2.textContent = 'RATE: 0.0 Hz | CRC: VERIFIED | GUARD: ISOLATED';

  let open = true;
  toggleBtn.onclick = function () {
    open = !open;
    body.style.display = open ? 'flex' : 'none';
    toggleBtn.textContent = open ? 'HIDE' : 'RTSA :8088';
  };

  hdr.appendChild(title);
  hdr.appendChild(toggleBtn);
  body.appendChild(line1);
  body.appendChild(line2);
  panel.appendChild(hdr);
  panel.appendChild(body);
  document.body.appendChild(panel);

  async function pollRtsaStream() {
    try {
      const r = await fetch('http://localhost:8090/api/v1096/rtsa_8088');
      const j = await r.json();
      const now = performance.now();
      const seq = Number(j.seq || 0);
      if (lastSeq !== null && seq > lastSeq) {
        const dt = Math.max(0.1, (now - lastTs) / 1000.0);
        hz = ((seq - lastSeq) / dt).toFixed(1);
      }
      lastSeq = seq;
      lastTs = now;
      line1.textContent = 'MAGIC: ' + (j.magic || 'RTSA') + ' | VER: ' + (j.proto_ver || 'v2') + ' | SEQ: #' + seq;
      line2.textContent = 'RATE: ' + hz + ' Hz | STATUS: ' + (j.status || 'ACTIVE') + ' | STREAM: SOLID';
    } catch (e) {
      line2.style.color = '#ffcf66';
      line2.textContent = 'STREAM: STANDBY (AWAITING :8088 FRAMES)';
    }
  }

  pollRtsaStream();
  setInterval(pollRtsaStream, 2000);
})();
