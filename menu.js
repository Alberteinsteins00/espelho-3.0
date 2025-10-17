(function(){
  var menu = document.getElementById('menu');
  var btnStart = document.getElementById('btnStart');
  var btnRestart = document.getElementById('btnRestart');
  if(!menu || !btnStart || !btnRestart) return;

  function hideMenu(){ menu.style.display = 'none'; }
  function showMenu(){ menu.style.display = 'flex'; }

  btnStart.addEventListener('click', function(){
    if(window.lightGame && window.lightGame.start) window.lightGame.start();
    hideMenu();
  });

  btnRestart.addEventListener('click', function(){
    if(window.lightGame && window.lightGame.restart) window.lightGame.restart();
    hideMenu();
  });

  // permitir Enter para começar
  window.addEventListener('keydown', function(e){ if(e.key === 'Enter' && menu.style.display !== 'none'){ if(window.lightGame && window.lightGame.start) window.lightGame.start(); hideMenu(); } });

  // inicialmente o menu fica visível (CSS controla layout)
})();
