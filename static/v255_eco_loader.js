(function(){
  try {
    Object.defineProperty(window, "devicePixelRatio", { get: () => 1.0 });
  } catch(e) {}
})();