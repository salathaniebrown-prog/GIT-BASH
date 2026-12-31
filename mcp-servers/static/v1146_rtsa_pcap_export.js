(function () {
  if (window.__V1146_PCAP__) return;
  window.__V1146_PCAP__ = true;

  function toHex(bytes) {
    return Array.from(bytes).map(function (b) {
      return b.toString(16).padStart(2, '0');
    }).join(' ');
  }

  function buildPacketBytes(meta) {
    const seq = Number(meta.seq || 1);
    const ver = Number(meta.proto_ver || 2);
    const magic = String(meta.magic || 'RTSA').slice(0, 4).padEnd(4, '\0');
    const jsonBytes = new TextEncoder().encode(JSON.stringify(meta));
    const totalLen = 16 + jsonBytes.length;
    const buf = new ArrayBuffer(totalLen);
    const view = new DataView(buf);
    const u8 = new Uint8Array(buf);

    for (let i = 0; i < 4; i++) u8[i] = magic.charCodeAt(i);
    view.setUint16(4, ver, false);
    view.setUint16(6, 0x0001, false);
    view.setUint32(8, seq, false);
    view.setUint32(12, jsonBytes.length, false);
    u8.set(jsonBytes, 16);
    return u8;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function attachCaptureBtn() {
    const deck = document.getElementById('v1145-rtsa-deck');
    if (!deck || document.getElementById('v1146-cap-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'v1146-cap-btn';
    btn.textContent = 'CAPTURE .BIN + HEX';
    btn.style.cssText = 'margin-top:4px;background:#003322;color:#76ff03;border:1px solid #76ff03;border-radius:3px;padding:2px 7px;font-family:monospace;font-size:9.5px;cursor:pointer;width:100%;';

    btn.onclick = async function () {
      btn.textContent = 'CAPTURING FRAME...';
      let meta = { magic: 'RTSA', proto_ver: 2, seq: Math.floor(Date.now() / 1000), status: 'CAPTURED', loc: '36.07N_79.79W' };
      try {
        const r = await fetch('http://localhost:8090/api/v1096/rtsa_8088');
        if (r.ok) meta = await r.json();
      } catch (e) {}

      const rawBytes = buildPacketBytes(meta);
      const seqTag = meta.seq || Date.now();
      const dumpObj = {
        captured_at: new Date().toISOString(),
        source_port: 8088,
        total_bytes: rawBytes.length,
        header_hex: toHex(rawBytes.slice(0, 16)),
        full_hex_dump: toHex(rawBytes),
        decoded_meta: meta
      };

      triggerDownload(new Blob([rawBytes], { type: 'application/octet-stream' }), 'rtsa_8088_frame_' + seqTag + '.bin');
      setTimeout(function () {
        triggerDownload(new Blob([JSON.stringify(dumpObj, null, 2)], { type: 'application/json' }), 'rtsa_8088_hexdump_' + seqTag + '.json');
      }, 250);

      btn.textContent = 'EXPORTED (' + rawBytes.length + ' B) .BIN + .JSON';
      setTimeout(function () { btn.textContent = 'CAPTURE .BIN + HEX'; }, 2800);
    };

    const body = deck.querySelector('div:nth-child(2)');
    if (body) body.appendChild(btn);
  }

  setTimeout(attachCaptureBtn, 900);
})();
