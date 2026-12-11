(function(){
  const origRAF = window.requestAnimationFrame;
  let frameTs = 0;
  window.requestAnimationFrame = function(cb){
    return origRAF(function(ts){
      if (ts - frameTs >= 32 || Math.abs(ts - frameTs) < 4) {
        if (ts - frameTs >= 32) frameTs = ts;
        cb(ts);
      } else {
        origRAF(cb);
      }
    });
  };
})();