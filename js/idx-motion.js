/* ══ Futuristic motion: staggered launcher reveal + section-header fade-up ══ */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) staggered reveal for the four-tool launcher cards
  var cards = [].slice.call(document.querySelectorAll('.tl-card'));
  if (cards.length) {
    if (reduce) { cards.forEach(function(c){ c.classList.add('reveal'); }); }
    else {
      var io = new IntersectionObserver(function(es){
        es.forEach(function(e){
          if (!e.isIntersecting) return;
          var i = cards.indexOf(e.target);
          e.target.style.transitionDelay = (i*0.09)+'s';
          e.target.classList.add('reveal');
          io.unobserve(e.target);
          setTimeout(function(){ e.target.style.transitionDelay=''; }, 1100 + i*90);
        });
      }, { threshold: 0.18 });
      cards.forEach(function(c){ io.observe(c); });
      setTimeout(function(){ cards.forEach(function(c){ c.classList.add('reveal'); }); }, 2600); // safety
    }
  }

  // 2) fade-up reveal for section headers
  if (!reduce) {
    var heads = [].slice.call(document.querySelectorAll(
      '.section-title, .section-desc, .cta-title, .cta-desc, .tl-head, .tl-eyebrow'));
    if (heads.length) {
      heads.forEach(function(h){ h.classList.add('fx-reveal'); });
      var io2 = new IntersectionObserver(function(es){
        es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('fx-in'); io2.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      heads.forEach(function(h){ io2.observe(h); });
      setTimeout(function(){ heads.forEach(function(h){ h.classList.add('fx-in'); }); }, 2800); // safety
    }
  }
})();
