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

  /* The deck: click, or press the button, to send the top sample to the back. */
  const deck = document.querySelector('[data-deck]');
  if (deck) {
    const poses = ['translate(0, 0) rotate(0deg)', 'translate(22px, 18px) rotate(1.5deg)', 'translate(44px, 36px) rotate(3deg)'];
    const order = [...deck.children];
    const lay = () => order.forEach((c, i) => { c.style.zIndex = order.length - i; c.style.transform = poses[i]; c.style.opacity = 1; c.setAttribute('aria-hidden', i === 0 ? 'false' : 'true'); });
    const next = () => {
      const top = order[0];
      if (!reduce) {
        top.style.transform = 'translate(-30%, -4%) rotate(-6deg)'; top.style.opacity = 0;
        setTimeout(() => { order.push(order.shift()); lay(); }, 380);
      } else { order.push(order.shift()); lay(); }
    };
    lay();
    deck.addEventListener('click', next);
    document.querySelector('[data-shuffle]')?.addEventListener('click', next);
    if (fine && !reduce) {
      deck.addEventListener('pointermove', (e) => {
        const r = deck.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        order[0].style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
      });
      deck.addEventListener('pointerleave', lay);
    }
  }

  /* Showreel: plays muted while on screen; "Watch with sound" restarts it with sound and native controls. */
  const reelVideo = document.querySelector('[data-reel]');
  if (reelVideo) {
    const reel = reelVideo.closest('.reel');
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
  gsap.timeline({ onComplete: () => loader.remove() })
    .from('.loader__name', { yPercent: 60, opacity: 0, duration: 1, ease }, 0)
    .to('.loader__bar i', { scaleX: 1, duration: 1.4, ease: 'power2.inOut' }, 0.1)
    .to(n, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(3, '0'); } }, 0.1)
    .to(loader, { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 1.6)
    .from('.sun', { yPercent: 40, scale: 0.85, opacity: 0, duration: 2.2, ease }, 1.9)
    .from('.hero__title .line__in', { yPercent: 105, duration: 1.4, stagger: 0.12, ease }, 2.05)
    .from('.hero .reveal', { y: 24, opacity: 0, duration: 1.2, stagger: 0.1, ease }, 2.3)
    .from('.nav', { yPercent: -100, opacity: 0, duration: 1.2, ease, clearProps: 'transform,opacity' }, 2.3);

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

  /* Services: pinned, glides sideways on wide screens. */
  ScrollTrigger.matchMedia({
    '(min-width: 60rem)': () => {
      const row = document.querySelector('.make__track');
      const dist = () => row.scrollWidth - innerWidth;
      const ride = gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.make', pin: '.make__pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true } });
      gsap.from('.panel--intro > *', { y: 40, opacity: 0, stagger: 0.1, duration: 1.2, ease, scrollTrigger: { trigger: '.make', start: 'top 70%' } });
      gsap.utils.toArray('.panel:not(.panel--intro)').forEach((p) => {
        gsap.from(p.querySelectorAll('.panel__body > *'), { x: 80, opacity: 0, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left 90%', end: 'left 50%', scrub: 1 } });
        const img = p.querySelector('.panel__photo:not(.panel__photo--ads) img');
        const proof = p.querySelector('.panel__proof');
        if (proof) gsap.fromTo(proof, { yPercent: 18 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
        if (img) gsap.fromTo(img, { xPercent: -8, scale: 1.15 }, { xPercent: 8, scale: 1.05, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: ride, start: 'left right', end: 'right left', scrub: true } });
      });
    },
    '(max-width: 59.99rem)': () => {
      gsap.utils.toArray('.panel').forEach((p) => gsap.from(p, { y: 60, opacity: 0, duration: 1.2, ease, scrollTrigger: { trigger: p, start: 'top 88%' } }));
    },
  });

  /* One idea, every size: the line grows from a story caption to a billboard. */
  const sizeLabel = document.querySelector('[data-size]');
  const steps = ['Story caption', 'Post', 'Poster', 'Billboard'];
  gsap.fromTo('.sizes__line', { scale: 0.2 }, {
    scale: 1.2, ease: 'none',
    scrollTrigger: { trigger: '.sizes', start: 'top top', end: 'bottom bottom', scrub: 1,
      onUpdate: (self) => { sizeLabel.textContent = steps[Math.min(steps.length - 1, Math.floor(self.progress * steps.length))]; } },
  });

  /* Section entrances: slow, masked, no bounce. */
  gsap.from('.ways__text > *', { y: 40, opacity: 0, stagger: 0.08, duration: 1.2, ease, scrollTrigger: { trigger: '.ways', start: 'top 72%' } });
  gsap.from('.card', { y: 80, opacity: 0, stagger: 0.12, duration: 1.4, ease, clearProps: 'opacity', scrollTrigger: { trigger: '.deck', start: 'top 80%' } });
  /* Instagram grids: the feed inside each frame scrolls with the page, alternating up and down; frames rise in. */
  gsap.from('.feeds .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.feeds', start: 'top 72%' } });
  gsap.from('.feeds__head p', { y: 30, opacity: 0, duration: 1.2, ease, scrollTrigger: { trigger: '.feeds', start: 'top 65%' } });
  gsap.from('.feed', { y: 80, opacity: 0, duration: 1.4, ease, stagger: 0.12, scrollTrigger: { trigger: '.feeds__row', start: 'top 85%' } });
  document.querySelectorAll('.feed').forEach((feed, i) => {
    const img = feed.querySelector('img');
    const win = feed.querySelector('.feed__window');
    const travel = () => -(img.offsetHeight - win.offsetHeight);
    const [from, to] = i % 2 ? [travel, 0] : [0, travel];
    gsap.fromTo(img, { y: from }, { y: to, ease: 'none', scrollTrigger: { trigger: '.feeds__row', start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true } });
    img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  });
  /* Showreel: the frame opens up from a tilted, inset card as it scrolls in. */
  gsap.from('.reel .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.reel', start: 'top 70%' } });
  gsap.from('.reel__text p, .reel__actions', { y: 30, opacity: 0, stagger: 0.1, duration: 1.2, ease, scrollTrigger: { trigger: '.reel', start: 'top 60%' } });
  gsap.fromTo('.reel__frame', { scale: 0.78, rotation: 5, yPercent: 12, clipPath: 'inset(14% 10% 14% 10% round 22px)' }, { scale: 1, rotation: 0, yPercent: 0, clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top 85%', end: 'center 55%', scrub: 1 } });
  gsap.from('.brands .word > span', { yPercent: 110, stagger: 0.06, duration: 1.3, ease, scrollTrigger: { trigger: '.brands', start: 'top 72%' } });
  gsap.from('.brands__head p', { y: 30, opacity: 0, duration: 1.2, ease, scrollTrigger: { trigger: '.brands', start: 'top 65%' } });
  /* Floating clients: each logo wanders on its own slow path, drifts with the pointer by depth, and parallaxes on scroll. */
  const field = document.querySelector('[data-field]');
  if (field) {
    const brands = [...field.querySelectorAll('.brand')];
    const depth = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 1;
    gsap.from(brands, { opacity: 0, scale: 0.7, duration: 1.6, ease, stagger: { each: 0.07, from: 'random' }, scrollTrigger: { trigger: field, start: 'top 80%' } });
    brands.forEach((li) => {
      const d = depth(li);
      const float = li.querySelector('.brand__float');
      if (!li.classList.contains('brand--next')) {
        const r = gsap.utils.random;
        const wander = () => gsap.to(float, { x: r(-36, 36) * d, y: r(-30, 30) * d, rotation: r(-5, 5), duration: r(5, 9), ease: 'sine.inOut', onComplete: wander });
        wander();
      }
      gsap.fromTo(li, { y: (d - 1) * 260 }, { y: -(d - 1) * 260, ease: 'none', scrollTrigger: { trigger: field, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    if (fine) {
      const movers = brands.map((li) => { const t = li.querySelector('img, a'); const d = depth(li); return { d, x: gsap.quickTo(t, 'x', { duration: 1.4, ease: 'power3.out' }), y: gsap.quickTo(t, 'y', { duration: 1.4, ease: 'power3.out' }) }; });
      field.addEventListener('pointermove', (e) => {
        const b = field.getBoundingClientRect();
        const nx = (e.clientX - b.left) / b.width - 0.5, ny = (e.clientY - b.top) / b.height - 0.5;
        movers.forEach((m) => { m.x(nx * 60 * m.d * m.d); m.y(ny * 40 * m.d * m.d); });
      });
      field.addEventListener('pointerleave', () => movers.forEach((m) => { m.x(0); m.y(0); }));
    }
  }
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
