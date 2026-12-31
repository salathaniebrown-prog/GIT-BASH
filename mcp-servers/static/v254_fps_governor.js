(function(){
  const origRAF = window.requestAnimationFrame;
  const minDelta = 50;
  let frameTs = 0;
  window.requestAnimationFrame = function(cb){
    return origRAF(function(ts){
      if (document.hidden) return;
      if (ts - frameTs >= minDelta) {
        frameTs = ts;
        cb(ts);
      } else {
        window.requestAnimationFrame(cb);
      }
    });
  };
})();
