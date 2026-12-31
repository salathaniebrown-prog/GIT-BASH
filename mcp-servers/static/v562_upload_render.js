// --- ASTRA v562 ONE-TAP GALLERY RENDER UPLOADER FOR ACTIVE CAM ---
(function () {
  if (window.__V562_UPLOAD__) return;
  window.__V562_UPLOAD__ = true;

  const camToFile = {
    'HALL': 'dc_hall.jpg',
    'AERIAL': 'dc_aerial.jpg',
    '16xH100': 'rack_h100.jpg',
    'FIBER': 'fiber_mpoe.jpg'
  };

  function detectTargetFile() {
    const camBtn = document.getElementById('v561-cam-btn');
    const txt = (camBtn ? camBtn.textContent : '').toUpperCase();
    if (txt.includes('AERIAL')) return 'dc_aerial.jpg';
    if (txt.includes('16XH100')) return 'rack_h100.jpg';
    if (txt.includes('FIBER')) return 'fiber_mpoe.jpg';
    return 'dc_hall.jpg';
  }

  function injectUploadButton() {
    if (document.getElementById('v562-upload-btn')) return;
    const camBtn = document.getElementById('v561-cam-btn');
    if (!camBtn || !camBtn.parentElement) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);

    const btn = document.createElement('button');
    btn.id = 'v562-upload-btn';
    btn.textContent = 'LOAD RENDER';
    btn.style.cssText = camBtn.style.cssText || '';
    btn.style.marginLeft = '4px';
    btn.style.borderColor = '#ffbe0b';
    btn.style.color = '#ffbe0b';

    btn.onclick = () => input.click();

    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const targetName = detectTargetFile();
      const orig = btn.textContent;
      btn.textContent = 'SAVING ' + targetName + '...';

      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('http://localhost:8330/api/v562/save_render', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: targetName, data_url: reader.result })
          });
          const data = await res.json();
          if (data.ok) {
            btn.textContent = 'SAVED ' + targetName + '!';
            setTimeout(() => location.reload(), 600);
          } else {
            btn.textContent = 'SAVE ERR';
          }
        } catch (e) {
          btn.textContent = '8330 OFFLINE';
        }
        setTimeout(() => { btn.textContent = orig; }, 1800);
      };
      reader.readAsDataURL(file);
    };

    camBtn.insertAdjacentElement('afterend', btn);
  }

  setInterval(injectUploadButton, 800);
  setTimeout(injectUploadButton, 300);
})();
