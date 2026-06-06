/* ══ Mobile nav menu (hamburger) ══ */
(function(){
  var t = document.getElementById('navToggle');
  var m = document.getElementById('navMenu');
  if (!t || !m) return;
  function close(){ t.classList.remove('open'); m.classList.remove('open'); t.setAttribute('aria-expanded','false'); }
  t.addEventListener('click', function(e){
    e.stopPropagation();
    var open = m.classList.toggle('open');
    t.classList.toggle('open', open);
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  m.addEventListener('click', function(e){ if (e.target.closest('a')) close(); });
  document.addEventListener('click', function(e){
    if (m.classList.contains('open') && !m.contains(e.target) && !t.contains(e.target)) close();
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
  window.addEventListener('resize', function(){ if (window.innerWidth > 860) close(); });
})();
