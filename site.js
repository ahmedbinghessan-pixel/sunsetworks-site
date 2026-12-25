/* Sunset Works: motion. Everything here is extra: without it, or with reduced motion, the page is complete and still. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* Wrap each word of a heading in a mask, keeping any <em> intact, for line-by-line reveals. */
  document.querySelectorAll('.split-words').forEach((el) => {
    el.setAttribute('aria-label', el.textContent);
    const parts = [];
    el.childNodes.forEach((node) => {
      if (node.nodeType === 3) node.textContent.split(/(\s+)/).forEach((w) => { if (!w) return; parts.push(/^\s+$/.test(w) ? ' ' : `<span class="word" aria-hidden="true"><span>${w}</span></span>`); });
      else parts.push(`<span class="word" aria-hidden="true"><span>${node.outerHTML}</span></span>`);
    });
    el.innerHTML = parts.join('');
  });

  /* Click a deck page or a still to see it large. */
  const box = document.querySelector('.lightbox');
  if (box && box.showModal) {
    const big = box.querySelector('img');
    document.querySelectorAll('.deck__card img, .still img').forEach((img) => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      const open = () => { big.src = img.currentSrc || img.src; big.alt = img.alt; box.showModal(); };
      img.addEventListener('click', open);
      img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    box.querySelector('.lightbox__close').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  }

  /* Showreel: plays muted while on screen; "Watch with sound" restarts it with sound and native controls. */
  const reelVideo = document.querySelector('[data-reel]');
  if (reelVideo) {
    const reel = reelVideo.closest('[data-reel-scope]');
    const toggle = reel.querySelector('[data-reel-toggle]');
    const bar = reel.querySelector('[data-reel-bar]');
    const canvas = reel.querySelector('.reel__ambient');
    const ctx = canvas.getContext('2d');
    let visible = false, withSound = false;
    reelVideo.controls = false;
    const setLabel = () => { const p = reelVideo.paused; toggle.setAttribute('aria-label', p ? 'Play the showreel' : 'Pause the showreel'); toggle.dataset.cursor = p ? 'Play' : 'Pause'; };
    const play = () => reelVideo.play().catch(() => {});
    if (!reduce) new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !withSound) play(); else if (!visible) reelVideo.pause();
    }, { threshold: 0.35 }).observe(reelVideo);
    toggle.addEventListener('click', () => { reelVideo.paused ? play() : reelVideo.pause(); });
    reel.querySelector('[data-reel-sound]').addEventListener('click', () => {
      withSound = true; reel.classList.add('has-sound');
      reelVideo.currentTime = 0; reelVideo.muted = false; reelVideo.loop = false; reelVideo.controls = true; play();
    });
    let last = 0;
    const paint = (t) => {
      if (!reelVideo.paused) {
        bar.style.transform = `scaleX(${reelVideo.currentTime / (reelVideo.duration || 1)})`;
        if (t - last > 120) { last = t; try { ctx.drawImage(reelVideo, 0, 0, canvas.width, canvas.height); } catch (_) {} }
        requestAnimationFrame(paint);
      }
    };
    reelVideo.addEventListener('play', () => { reel.classList.add('is-playing'); setLabel(); requestAnimationFrame(paint); });
    reelVideo.addEventListener('pause', () => { reel.classList.remove('is-playing'); setLabel(); });
    setLabel();
  }

  if (reduce || !hasGsap) { root.classList.remove('motion'); return; }

  /* ---------------- Motion from here on ---------------- */
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const ease = 'expo.out';

  /* Smooth scroll. */
  let lenis = null;
  if (typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.075, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = document.querySelector(id); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: id === '#top' ? 0 : -10, duration: 1.6 });
    }));
  }

  /* Loader: the name, a thin line filling, then the curtain lifts. */
  const loader = document.querySelector('.loader');
  const count = document.querySelector('.loader__count');
  const n = { v: 0 };
  /* Then the hero holds back: darkness, one line of light on the horizon, a slow sunrise,
     and only then the words, one at a time, with the actions last. */
  gsap.set('.dusk', { opacity: 1 });
  gsap.timeline({ onComplete: () => loader.remove() })
    .from('.loader__name', { yPercent: 60, opacity: 0, duration: 1, ease }, 0)
    .to('.loader__bar i', { scaleX: 1, duration: 1.3, ease: 'power2.inOut' }, 0.1)
    .to(n, { v: 100, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(3, '0'); } }, 0.1)
    .to(loader, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 1.5)
    .addLabel('dark', 2.4)
    .to('.horizon-line', { scaleX: 1, opacity: 1, duration: 1.6, ease: 'power3.inOut' }, 'dark')
    .from('.sun-rise', { yPercent: 46, duration: 3.6, ease: 'power2.out' }, 'dark+=1.1')
    .to('.dusk', { opacity: 0, duration: 3.2, ease: 'power1.inOut' }, 'dark+=1.3')
    .from('.glint', { opacity: 0, duration: 2, ease: 'none' }, 'dark+=2.6')
    .to('.horizon-line', { opacity: 0.35, duration: 2, ease: 'none' }, 'dark+=2.6')
    .from('.hero__kicker', { opacity: 0, y: 12, duration: 1.4, ease }, 'dark+=2.2')
    .from('.hero__title .line__in', { yPercent: 130, opacity: 0, duration: 1.5, stagger: 0.75, ease }, 'dark+=2.9')
    .from('.hero__title em', { textShadow: '0 0 60px rgba(217, 194, 255, 1)', duration: 2.4, ease: 'power2.out' }, 'dark+=3.65')
    .from('.hero__sub span:first-child', { y: 24, opacity: 0, duration: 1.2, ease }, 'dark+=4.7')
    .from('.hero__sub span:last-child', { y: 24, opacity: 0, duration: 1.2, ease }, 'dark+=5.5')
    .from('.hero__actions', { y: 24, opacity: 0, duration: 1.2, ease }, 'dark+=6')
    .from('.nav', { yPercent: -100, opacity: 0, duration: 1.2, ease, clearProps: 'transform,opacity' }, 'dark+=6.3')
    .from('.hero__scroll', { opacity: 0, duration: 1, ease: 'none' }, 'dark+=6.6');

  /* The sun sets as you scroll, the sky cools, the title drifts. */
  const hero = document.querySelector('.hero');
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 } })
    .to('.sun', { yPercent: 62, scale: 1.08, ease: 'none' }, 0)
    .to('.sky', { '--sky-glow': '#2a1150', ease: 'none' }, 0)
    .to('.hero__title', { yPercent: -22, opacity: 0.2, ease: 'none' }, 0)
    .to('.hero__foot', { y: -40, opacity: 0, ease: 'none' }, 0);

  /* The sun leans a little toward the pointer. */
  if (fine) {
    const sx = gsap.quickTo('.sun', 'x', { duration: 2, ease: 'power3' }), sy = gsap.quickTo('.sun', 'y', { duration: 2, ease: 'power3' });
    hero.addEventListener('pointermove', (e) => { sx((e.clientX / innerWidth - 0.5) * 40); sy((e.clientY / innerHeight - 0.5) * 20); });
  }

  /* Ticker: scroll speed gives it a slight lean. */
  const track = document.querySelector('.ticker__track');
  ScrollTrigger.create({
    trigger: '.ticker', start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => { const v = gsap.utils.clamp(-8, 8, self.getVelocity() / 250); gsap.to(track, { skewX: -v, duration: 0.6, ease: 'power3', overwrite: true }); },
  });

  /* The work: one section that glides sideways on wide screens: showreel, stills, feeds, then each service. */
  gsap.from('.panel--reel .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.work', start: 'top 70%' } });
  gsap.from('.reel__text p, .reel__actions', { y: 30, opacity: 0, stagger: 0.1, duration: 1.2, ease, scrollTrigger: { trigger: '.work', start: 'top 60%' } });
  gsap.fromTo('.reel__frame', { scale: 0.8, rotation: 4, clipPath: 'inset(12% 10% 12% 10% round 22px)' }, { scale: 1, rotation: 0, clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'none', scrollTrigger: { trigger: '.work', start: 'top 90%', end: 'top 10%', scrub: 1 } });
  ScrollTrigger.matchMedia({
    '(min-width: 60rem)': () => {
      const row = document.querySelector('.make__track');
      const dist = () => row.scrollWidth - innerWidth;
      const ride = gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.work', pin: '.make__pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true } });
      gsap.utils.toArray('.panel:not(.panel--reel)').forEach((p) => {
        gsap.from(p.querySelectorAll('.panel__body > *, .panel__head > *'), { x: 80, opacity: 0, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left 90%', end: 'left 50%', scrub: 1 } });
        const img = p.querySelector('.panel__photo:not(.panel__photo--ads) img');
        const proof = p.querySelector('.panel__proof');
        if (proof) gsap.fromTo(proof, { yPercent: 18 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
        if (img) gsap.fromTo(img, { xPercent: -8, scale: 1.15 }, { xPercent: 8, scale: 1.05, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
      });
      /* Stills: columns drift against each other as they pass; feeds rise in one by one. */
      gsap.utils.toArray('.still').forEach((s, i) => {
        const up = Math.floor(i / 2) % 2 ? 1 : -1;
        gsap.fromTo(s, { y: 36 * up }, { y: -36 * up, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
      });
      gsap.utils.toArray('.feed').forEach((f) => gsap.from(f, { y: 60, opacity: 0, ease: 'none', scrollTrigger: { trigger: f, containerAnimation: ride, start: 'left 95%', end: 'left 65%', scrub: 1 } }));
    },
    '(max-width: 59.99rem)': () => {
      gsap.utils.toArray('.panel:not(.panel--reel)').forEach((p) => gsap.from(p, { y: 60, opacity: 0, duration: 1.2, ease, scrollTrigger: { trigger: p, start: 'top 88%' } }));
    },
  });

  /* Calendars: the heading rises, the deck pile fans out as you scroll, the month fills in. */
  gsap.from('.cal__head .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.cal', start: 'top 70%' } });
  gsap.from('.cal__head p', { y: 30, opacity: 0, duration: 1.2, ease, scrollTrigger: { trigger: '.cal', start: 'top 65%' } });
  ScrollTrigger.matchMedia({
    '(min-width: 60rem)': () => {
      const cards = gsap.utils.toArray('.deck__card');
      const mid = (cards.length - 1) / 2;
      cards.forEach((c, i) => {
        const o = i - mid;
        gsap.set(c, { zIndex: 5 - Math.abs(Math.round(o)) });
        gsap.fromTo(c, { x: 0, y: 40, rotation: o * 3, scale: 0.92 }, { x: () => o * Math.min(innerWidth * 0.125, 200), y: Math.abs(o) * 26, rotation: o * 6, scale: 1, ease: 'none', scrollTrigger: { trigger: '.deck', start: 'top 85%', end: 'top 30%', scrub: 1, invalidateOnRefresh: true } });
      });
    },
  });
  gsap.from('.cal__post', { y: 16, opacity: 0, duration: 0.7, stagger: 0.05, ease, scrollTrigger: { trigger: '.cal__grid', start: 'top 75%' } });

  /* How a month works: the line draws through the steps; each step rises as it's reached. */
  gsap.from('.how .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.how', start: 'top 70%' } });
  gsap.from('.faq .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.faq', start: 'top 75%' } });
  ScrollTrigger.matchMedia({
    '(min-width: 60rem)': () => { gsap.to('.how__line i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.how__track', start: 'top 80%', end: 'bottom 50%', scrub: 1 } }); },
    '(max-width: 59.99rem)': () => { gsap.to('.how__line i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.how__track', start: 'top 70%', end: 'bottom 60%', scrub: 1 } }); },
  });
  gsap.utils.toArray('.step').forEach((s, i) => gsap.from(s, { y: 40, opacity: 0, duration: 1.1, ease, scrollTrigger: { trigger: '.how__track', start: `top ${80 - i * 8}%` } }));
  gsap.from('.faq__item', { y: 24, opacity: 0, stagger: 0.08, duration: 1, ease, scrollTrigger: { trigger: '.faq__list', start: 'top 80%' } });

  /* One idea, every size: the line grows from a story caption to a billboard. */
  const sizeLabel = document.querySelector('[data-size]');
  const steps = ['Story caption', 'Post', 'Poster', 'Billboard'];
  gsap.fromTo('.sizes__line', { scale: 0.2 }, {
    scale: 1.2, ease: 'none',
    scrollTrigger: { trigger: '.sizes', start: 'top top', end: 'bottom bottom', scrub: 1,
      onUpdate: (self) => { sizeLabel.textContent = steps[Math.min(steps.length - 1, Math.floor(self.progress * steps.length))]; } },
  });

  /* Section entrances: slow, masked, no bounce. */
  gsap.from('.contact .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.contact', start: 'top 70%' } });
  gsap.from('.contact .eyebrow, .contact__row > *', { y: 30, opacity: 0, stagger: 0.1, duration: 1.2, ease, scrollTrigger: { trigger: '.contact__row', start: 'top 92%' } });
  gsap.fromTo('.contact__glow', { scale: 0.6, opacity: 0.3 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* Nav: clear over the sunset, solid once you scroll; tucks away going down, returns going up. */
  const nav = document.querySelector('.nav');
  let lastY = 0;
  const onScroll = (y) => { nav.classList.toggle('is-solid', y > 40); nav.classList.toggle('is-hidden', y > 300 && y > lastY + 2); if (y < lastY - 2) nav.classList.remove('is-hidden'); lastY = y; };
  if (lenis) lenis.on('scroll', (l) => onScroll(l.scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  /* Magnetic circle. */
  if (fine) document.querySelectorAll('.magnet').forEach((m) => {
    const x = gsap.quickTo(m, 'x', { duration: 0.8, ease: 'power3' }), y = gsap.quickTo(m, 'y', { duration: 0.8, ease: 'power3' });
    m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.3); });
    m.addEventListener('pointerleave', () => { x(0); y(0); });
  });

  /* Cursor: a small dot that opens into a label over anything you can act on. */
  /* The coral light: a soft glow trails the pointer, and italic words warm to coral where it passes. */
  const glow = document.querySelector('.cursor-glow');
  const lit = [...document.querySelectorAll('h1 em, h2 em, h3 em, .sizes__line em, .foot__track em')];
  if (fine) {
    const gx = gsap.quickTo(glow, 'x', { duration: 1.1, ease: 'power3' }), gy = gsap.quickTo(glow, 'y', { duration: 1.1, ease: 'power3' });
    let px = -999, py = -999, queued = false;
    const light = () => {
      queued = false;
      lit.forEach((em) => {
        const r = em.getBoundingClientRect();
        if (r.bottom < -300 || r.top > innerHeight + 300) return;
        em.style.setProperty('--lx', `${px - r.left}px`); em.style.setProperty('--ly', `${py - r.top}px`);
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(light); } };
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; gx(px); gy(py); glow.classList.add('is-on'); queue(); }, { passive: true });
    addEventListener('scroll', queue, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => glow.classList.remove('is-on'));
  }

  const cursor = document.querySelector('.cursor');
  if (fine && cursor) {
    const label = cursor.querySelector('.cursor__label');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3' }), cy = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); });
    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('pointerenter', () => { cursor.classList.add('is-big'); label.textContent = el.dataset.cursor; });
      el.addEventListener('pointerleave', () => { cursor.classList.remove('is-big'); label.textContent = ''; });
    });
  }

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
