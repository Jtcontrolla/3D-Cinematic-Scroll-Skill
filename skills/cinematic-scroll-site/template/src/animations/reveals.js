import { gsap, ScrollTrigger, SplitText, EASE, isTouch, prefersReducedMotion } from '../core/gsap.js';

/**
 * Section choreography over the film. Entrances animate children; exits
 * animate the parent block, so the two never fight over one property.
 * Everything is opt-in through attributes, so markup stays declarative:
 *
 *   [data-dim="0.6"]     how dark the film overlay is while the section is on stage
 *   [data-split]         headline rises word by word out of a mask
 *   [data-reveal]        block arrives out of a blur (glass panels, copy)
 *   [data-reveal="up"]   block simply rises
 *   [data-depth="0.5"]   parallax relative to the film (+ slower, - faster)
 *   [data-count="1914"]  counter (data-decimals, data-prefix, data-suffix)
 *   [data-exit]          block lifts away as it leaves the top
 *   .statement__line     fills from outline to solid as it scrolls through
 *   [data-batch]         cards rise in batches with a slight 3D tilt
 *   [data-scale-in]      element grows into place while scrolling (finale lines)
 */
export function initReveals({ root = document.body, dimmer }) {
  const reduced = prefersReducedMotion();
  const touch = isTouch();
  const splits = [];

  const ctx = gsap.context(() => {
    // Film dimming per section (also in reduced motion: it is about contrast).
    root.querySelectorAll('[data-dim]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (self.isActive) gsap.to(dimmer, { opacity: Number(sec.dataset.dim), duration: reduced ? 0 : 1.2, ease: EASE.inOut, overwrite: true });
        },
      });
    });

    if (reduced) return;

    // Hero leaves as the film begins.
    const hero = root.querySelector('.hero');
    if (hero) {
      gsap.to(hero.querySelectorAll('.hero__inner > *'), {
        autoAlpha: 0, y: -90, stagger: 0.04, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 25%', scrub: true },
      });
    }

    root.querySelectorAll('[data-split]').forEach((h) => {
      const split = SplitText.create(h, { type: 'words,lines', wordsClass: 'word', linesClass: 'line', mask: 'lines', aria: 'auto' });
      splits.push(split);
      gsap.fromTo(split.words, { yPercent: 115 }, {
        yPercent: 0, stagger: 0.045, duration: 1.15, ease: EASE.out,
        scrollTrigger: { trigger: h, start: 'top 86%', toggleActions: 'play none none reverse' },
      });
    });

    root.querySelectorAll('[data-reveal]').forEach((p) => {
      const blur = p.dataset.reveal !== 'up';
      gsap.fromTo(p, { autoAlpha: 0, y: 60, ...(blur ? { filter: 'blur(12px)' } : {}) }, {
        autoAlpha: 1, y: 0, ...(blur ? { filter: 'blur(0px)', clearProps: 'filter' } : {}), duration: 1.2, ease: EASE.out,
        scrollTrigger: { trigger: p, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
    });

    root.querySelectorAll('.statement__line').forEach((line, i) => {
      gsap.fromTo(line, { xPercent: i % 2 ? 8 : -8, autoAlpha: 0.2 }, {
        xPercent: 0, autoAlpha: 1, ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 95%', end: 'top 55%', scrub: true },
      });
      gsap.fromTo(line, { '--fill': '0%' }, {
        '--fill': '100%', ease: 'none',
        scrollTrigger: { trigger: line, start: 'top 72%', end: 'top 38%', scrub: true },
      });
    });

    root.querySelectorAll('[data-exit]').forEach((b) => {
      gsap.to(b, {
        autoAlpha: 0, y: -60, ease: 'none',
        scrollTrigger: { trigger: b, start: 'bottom 30%', end: 'bottom -5%', scrub: true },
      });
    });

    root.querySelectorAll('[data-depth]').forEach((el) => {
      const d = Number(el.dataset.depth) * (touch ? 0.4 : 1);
      gsap.fromTo(el, { yPercent: 20 * d }, {
        yPercent: -20 * d, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // Cards in batches, rising with a slight tilt toward the viewer.
    const groups = new Map();
    root.querySelectorAll('[data-batch]').forEach((el) => {
      const key = el.dataset.batch || 'default';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    });
    groups.forEach((els) => {
      gsap.set(els, { autoAlpha: 0, y: 80, rotateX: 12, transformPerspective: 1200 });
      ScrollTrigger.batch(els, {
        start: 'top 92%',
        onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, rotateX: 0, stagger: 0.09, duration: 1.1, ease: EASE.out, overwrite: true }),
        onLeaveBack: (b) => gsap.to(b, { autoAlpha: 0, y: 80, rotateX: 12, stagger: 0.04, duration: 0.5, ease: EASE.in, overwrite: true }),
      });
    });

    root.querySelectorAll('[data-scale-in]').forEach((el) => {
      gsap.fromTo(el, { scale: 0.84, autoAlpha: 0.2, letterSpacing: '0.06em' }, {
        scale: 1, autoAlpha: 1, letterSpacing: '0em', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true },
      });
    });

    // Hairlines draw across as their section arrives.
    root.querySelectorAll('[data-rule]').forEach((el) => {
      gsap.fromTo(el, { scaleX: 0 }, {
        scaleX: 1, transformOrigin: 'left center', duration: 1.4, ease: EASE.inOut,
        scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' },
      });
    });
  }, root);

  // Counters run in reduced motion too, instantly.
  const counters = [...root.querySelectorAll('[data-count]')].map((el) => {
    const to = Number(el.dataset.count);
    const dec = Number(el.dataset.decimals || 0);
    const fmt = (v) => `${el.dataset.prefix || ''}${v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })}${el.dataset.suffix || ''}`;
    const obj = { v: 0 };
    el.textContent = fmt(reduced ? to : 0);
    return ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(obj, { v: to, duration: reduced ? 0 : 1.8, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(obj.v); } }),
    });
  });

  return {
    destroy() {
      counters.forEach((t) => t.kill());
      splits.forEach((s) => s.revert());
      ctx.revert();
    },
  };
}
