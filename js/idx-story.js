(function() {
  function initStory() {
    const section = document.getElementById('story-section');
    const steps   = Array.from(document.querySelectorAll('.story-step'));
    const dots    = Array.from(document.querySelectorAll('.story-dot'));
    const glow    = document.getElementById('story-glow');
    if (!section || steps.length === 0) return;

    // On mobile/tablet the story is a stacked flow, reveal each card on scroll
    // (keeps the entrance animation, without the overlapping pinned behaviour).
    if (window.matchMedia('(max-width: 900px)').matches) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
        });
      }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
      steps.forEach(s => io.observe(s));
      // safety: reveal the first step immediately if already on screen
      if (steps[0]) steps[0].classList.add('in-view');
      return;
    }

    const TOTAL = steps.length;
    const glows = [
      'radial-gradient(ellipse 60% 50% at 30% 60%, rgba(86,201,216,0.07) 0%, transparent 70%)',
      'radial-gradient(ellipse 50% 60% at 20% 50%, rgba(86,201,216,0.12) 0%, transparent 65%)',
      'radial-gradient(ellipse 55% 50% at 75% 55%, rgba(86,201,216,0.12) 0%, transparent 65%)',
      'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(99,102,241,0.10) 0%, transparent 70%)',
      'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(34,197,94,0.09) 0%, transparent 70%)',
    ];

    let current = -1;

    function showStep(i) {
      i = Math.max(0, Math.min(TOTAL - 1, i));
      if (i === current) return;
      current = i;
      if (glow) glow.style.background = glows[i];
      dots.forEach((d, di) => {
        d.style.background = di === i ? 'rgba(86,201,216,0.9)' : 'rgba(255,255,255,0.2)';
        d.style.transform  = di === i ? 'scale(1.5)' : 'scale(1)';
      });
      steps.forEach((s, si) => {
        const on = si === i;
        s.style.opacity   = on ? '1' : '0';
        s.style.transform = on ? 'translateY(0px)' : (si < i ? 'translateY(-50px)' : 'translateY(50px)');
        s.classList.toggle('active', on);
      });
    }

    function onScroll() {
      const sectionTop    = section.getBoundingClientRect().top;
      const scrolledInto  = -sectionTop;                          // px scrolled past section top
      const scrollable    = section.offsetHeight - window.innerHeight; // total scrollable range
      if (scrolledInto < 0 || scrollable <= 0) { showStep(0); return; }
      if (scrolledInto >= scrollable)           { showStep(TOTAL - 1); return; }
      const progress = scrolledInto / scrollable;                 // 0 → 1
      showStep(Math.floor(progress * TOTAL));
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // run once on load in case page already scrolled
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStory);
  } else {
    initStory();
  }
})();
