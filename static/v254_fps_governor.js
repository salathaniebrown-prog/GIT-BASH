(function(){
  const origRAF = window.requestAnimationFrame;
  let last = 0;
  window.requestAnimationFrame = function(cb){
    return origRAF(function(ts){
      if (ts - last >= 33) { last = ts; cb(ts); }
      else { origRAF(cb); }
    });
  };
})();