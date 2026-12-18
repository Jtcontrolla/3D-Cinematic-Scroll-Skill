import { gsap, isTouch, prefersReducedMotion } from '../core/gsap.js';

/**
 * Lightweight 3D without WebGL: CSS perspective + transforms.
 *
 * [data-tilt]      card tilts toward the pointer, a glare follows it, and
 *                  children with [data-tilt-depth="40"] float above the card
 * [data-magnetic]  button drifts toward the pointer and springs back
 *
 * Mouse only, and off for reduced motion.
 */
export function initDepth(root = document) {
  if (isTouch() || prefersReducedMotion()) return { destroy() {} };
  const cleanups = [];

  const bindTilt = (card) => {
    if (card.dataset.tiltBound) return;
    card.dataset.tiltBound = '1';
    const max = Number(card.dataset.tilt) || 8;
    gsap.set(card, { transformPerspective: 1000, transformStyle: 'preserve-3d' });
    const rx = gsap.quickTo(card, 'rotateX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotateY', { duration: 0.6, ease: 'power3.out' });
    const layers = [...card.querySelectorAll('[data-tilt-depth]')].map((l) => {
      gsap.set(l, { z: Number(l.dataset.tiltDepth) });
      return l;
    });
    const move = (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      ry((x - 0.5) * max * 2);
      rx((0.5 - y) * max * 2);
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    };
    const enter = () => card.classList.add('is-tilting');
    const leave = () => { rx(0); ry(0); card.classList.remove('is-tilting'); };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', leave);
    cleanups.push(() => {
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointerleave', leave);
      gsap.set([card, ...layers], { clearProps: 'transform' });
      delete card.dataset.tiltBound;
    });
  };

  const bindMagnetic = (el) => {
    if (el.dataset.magBound) return;
    el.dataset.magBound = '1';
    const strength = Number(el.dataset.magnetic) || 0.3;
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * strength);
      y((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      delete el.dataset.magBound;
    });
  };

  const scan = (scope = root) => {
    scope.querySelectorAll('[data-tilt]').forEach(bindTilt);
    scope.querySelectorAll('[data-magnetic]').forEach(bindMagnetic);
  };
  scan();

  return {
    /** Call after rendering new cards. */
    scan,
    destroy: () => cleanups.forEach((fn) => fn()),
  };
}
