(function(){
  setInterval(function(){
    var cvs = document.querySelectorAll("canvas");
    for (var i = 1; i < cvs.length; i++) {
      cvs[i].style.zIndex = "60";
      cvs[i].style.pointerEvents = "none";
      cvs[i].style.display = "block";
      cvs[i].style.opacity = "1";
    }
  }, 500);
})();
