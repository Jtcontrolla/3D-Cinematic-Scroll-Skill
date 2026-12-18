import { gsap, EASE, prefersReducedMotion } from '../core/gsap.js';

/**
 * Loader with real progress (the film download), then a curtain exit.
 * Markup lives in index.html (.loader) so it paints before any JS runs.
 */
export function createLoader(el) {
  const pct = el.querySelector('.loader__pct');
  const line = el.querySelector('.loader__line i');
  const reduced = prefersReducedMotion();
  gsap.fromTo(el.querySelector('.loader__mark'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: reduced ? 0 : 1.1 });

  let shown = -1;
  const setLine = gsap.quickTo(line, 'scaleX', { duration: 0.6, ease: 'power3.out' });

  return {
    progress(p) {
      const v = Math.round(Math.min(1, Math.max(0, p)) * 100);
      if (v === shown) return;
      shown = v;
      pct.textContent = `${v}%`;
      setLine(v / 100);
    },
    exit() {
      this.progress(1);
      const d = reduced ? 0.01 : 1;
      return gsap
        .timeline({ delay: reduced ? 0 : 0.3 })
        .to(el.querySelectorAll('.loader__meta, .loader__line'), { autoAlpha: 0, duration: 0.35 * d, ease: EASE.in })
        .to(el.querySelector('.loader__word'), { letterSpacing: '0.6em', autoAlpha: 0, duration: 0.7 * d, ease: EASE.in }, '-=0.1')
        .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 1.1 * d, ease: EASE.inOut }, '-=0.25')
        .set(el, { display: 'none' });
    },
  };
}
