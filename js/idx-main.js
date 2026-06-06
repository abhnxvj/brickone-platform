
  /* ══ VIDEO BACKGROUND: fade-in/fade-out loop logic ══ */
  (function() {

  /* ── Remove curtain after lift ── */
  setTimeout(() => {
    const c = document.getElementById('page-curtain');
    if (c) { c.addEventListener('animationend', () => c.classList.add('gone')); }
  }, 800);

  /* ── Smooth scroll ── */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
    });
  });

  /* ── Animated number counter ── */
  function animateCounter(el, target, prefix, suffix, duration) {
    const start = performance.now();
    const fmt = n => {
      if (n >= 10000000) return prefix + (n / 10000000).toFixed(1) + 'Cr' + suffix;
      if (n >= 100000)   return prefix + (n / 100000).toFixed(1) + 'L' + suffix;
      return prefix + Math.round(n).toLocaleString('en-IN') + suffix;
    };
    const tick = now => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * ease);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ── Count up stat numbers on load ── */
  window.addEventListener('load', () => {
    setTimeout(() => {
      const stats = [
        { selector: '.stat-num:nth-child(1)', target: 500000000, pre: '₹', suf: '' },
      ];
      // Simple text counters for stats
      const statEls = document.querySelectorAll('.stat-num');
      const statData = [
        { target: 500000000, pre: '₹', suf: '' },
        { target: 200000,    pre: '', suf: '+' },
        { target: 320000,    pre: '₹', suf: '' },
        { target: 4.9,       pre: '', suf: '★', isFloat: true },
      ];
      statEls.forEach((el, i) => {
        const d = statData[i];
        if (!d) return;
        if (d.isFloat) {
          let v = 0; const step = d.target / 60;
          const iv = setInterval(() => {
            v = Math.min(v + step, d.target);
            el.textContent = d.pre + v.toFixed(1) + d.suf;
            if (v >= d.target) clearInterval(iv);
          }, 20);
        } else {
          animateCounter(el, d.target, d.pre, d.suf, 1600);
        }
      });
    }, 1300);
  });

  /* ── Scroll-triggered entrance for bento / steps / testimonials ── */
  const obs = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const dir = el.dataset.dir || 'bottom';
      const delay = parseFloat(el.dataset.delay || 0);
      const dirMap = {
        bottom:      'fromBottom',
        left:        'fromLeft',
        right:       'fromRight',
        topleft:     'fromTopLeft',
        topright:    'fromTopRight',
        bottomleft:  'fromBottomLeft',
        bottomright: 'fromBottomRight',
        zoom:        'zoomIn',
        drop:        'dropBounce',
      };
      const anim = dirMap[dir] || 'fromBottom';
      el.style.animation = `${anim} 0.8s cubic-bezier(0.16,1,0.3,1) ${delay}s both`;
      obs.unobserve(el);
    });
  }, { threshold: 0.01, rootMargin: '0px 0px 0px 0px' });

  document.querySelectorAll('.how-step, .testi-card').forEach((el, i) => {
    el.style.opacity = '0';
    const dirs = ['bottom', 'left', 'right', 'bottomleft', 'bottomright', 'zoom', 'drop', 'topleft', 'topright'];
    el.dataset.dir = dirs[i % dirs.length];
    el.dataset.delay = ((i % 4) * 0.12).toFixed(2);
    obs.observe(el);
    // Fallback: ensure visibility after 1.5s regardless
    setTimeout(() => { el.style.opacity = '1'; }, 1500);
  });

  /* ── Staggered word reveal in headline ── */
  document.querySelectorAll('#heroHeadline .word > span').forEach((w, i) => {
    w.style.animationDelay = (0.45 + i * 0.13) + 's';
  });

  /* ── Generate floating cool particles ── */
  (function makeParticles(){
    const host = document.getElementById('heroParticles');
    if (!host) return;
    const N = 12;
    for (let i = 0; i < N; i++) {
      const s = document.createElement('span');
      const size = 1.5 + Math.random() * 3.5;
      s.style.width = s.style.height = size + 'px';
      s.style.left = Math.random() * 100 + '%';
      s.style.bottom = (-10 - Math.random() * 20) + '%';
      s.style.animationDuration = (12 + Math.random() * 16) + 's';
      s.style.animationDelay = (-Math.random() * 18) + 's';
      s.style.opacity = 0.18 + Math.random() * 0.35;
      host.appendChild(s);
    }
  })();

  /* ── Parallax: hero visual drifts on scroll ── */
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const vis = document.querySelector('.hero-visual');
    if (vis && scrollY < window.innerHeight) {
      vis.style.transform = `translateY(${scrollY * 0.12}px)`;
    }
    const rings = document.querySelector('.hero-bg-shafts');
    if (rings && scrollY < window.innerHeight) {
      rings.style.opacity = Math.max(0, 0.5 - scrollY / 700);
    }
    /* hero recedes (sinks, scales, blurs, dims) as the tools card slides up over it */
    const hc = document.querySelector('.hero-content');
    if (hc) {
      const p = Math.min(scrollY / window.innerHeight, 1); // 0 → 1
      hc.style.transform = `translateY(${p * 26}px) scale(${1 - p * 0.06})`;
      hc.style.opacity = `${1 - p * 0.7}`;
      hc.style.filter = `blur(${(p * 3).toFixed(2)}px)`;
    }
  }, { passive: true });

  /* ── Pointer tilt on the cinematic visual ── */
  const heroVisual = document.querySelector('.hero-visual');
  const heroSection = document.querySelector('.hero');
  if (heroVisual && heroSection) {
    heroSection.addEventListener('mousemove', e => {
      const r = heroSection.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width  - 0.5);
      const y = ((e.clientY - r.top)  / r.height - 0.5);
      heroVisual.style.transform =
        `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    heroSection.addEventListener('mouseleave', () => {
      heroVisual.style.transform = '';
    });
  }

  /* ── Magnetic hover on primary button ── */
  document.querySelectorAll('.btn-primary').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top  - r.height / 2) * 0.25;
      btn.style.transform = `translate(${x}px, ${y}px) scale(1.04)`;
    });
    btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
  });

  /* ── Cursor glow trail ── */
  const glow = document.createElement('div');
  Object.assign(glow.style, {
    position: 'fixed', pointerEvents: 'none', zIndex: '9999',
    width: '320px', height: '320px', borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(86,201,216,0.20) 0%, transparent 65%)',
    transform: 'translate(-50%, -50%)',
    transition: 'left 0.12s ease, top 0.12s ease',
    left: '-500px', top: '-500px',
  });
  document.body.appendChild(glow);
  document.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
  });
