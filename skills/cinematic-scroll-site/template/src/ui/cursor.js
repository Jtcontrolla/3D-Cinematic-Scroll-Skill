import { gsap, isTouch, prefersReducedMotion } from '../core/gsap.js';

/**
 * A frosted ring that trails the pointer with a precise dot at its centre.
 * Elements opt in to states with data-cursor="link|button|card|hotspot|drag"
 * and an optional data-cursor-label ("Discover", "View", "Drag").
 * Disabled on touch devices; the native cursor returns over form fields.
 */
export function initCursor() {
  if (isTouch()) return { destroy() {} };

  const root = document.documentElement;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="cursor__ring"><span class="cursor__label"></span></div><div class="cursor__dot"></div>';
  document.body.appendChild(el);
  root.classList.add('has-cursor');

  const ring = el.querySelector('.cursor__ring');
  const dot = el.querySelector('.cursor__dot');
  const label = el.querySelector('.cursor__label');
  const lag = prefersReducedMotion() ? 0.01 : 0.45;

  const ringX = gsap.quickTo(ring, 'x', { duration: lag, ease: 'power3.out' });
  const ringY = gsap.quickTo(ring, 'y', { duration: lag, ease: 'power3.out' });
  const dotX = gsap.quickTo(dot, 'x', { duration: 0.06, ease: 'power3.out' });
  const dotY = gsap.quickTo(dot, 'y', { duration: 0.06, ease: 'power3.out' });

  let state = '';
  const setState = (target) => {
    const t = target?.closest?.('[data-cursor]');
    const next = t ? t.dataset.cursor : '';
    const text = t?.dataset.cursorLabel || '';
    if (next === state && label.textContent === text) return;
    state = next;
    el.dataset.state = next;
    label.textContent = text;
  };

  const onMove = (e) => {
    ringX(e.clientX); ringY(e.clientY);
    dotX(e.clientX); dotY(e.clientY);
    el.classList.add('is-visible');
  };
  const onOver = (e) => setState(e.target);
  const onDown = () => el.classList.add('is-down');
  const onUp = () => el.classList.remove('is-down');
  const onLeave = () => el.classList.remove('is-visible');

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  root.addEventListener('pointerleave', onLeave);

  return {
    /** Re-read the state under the pointer (after DOM under it changed). */
    reset: () => setState(null),
    destroy() {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointerleave', onLeave);
      root.classList.remove('has-cursor');
      el.remove();
    },
  };
}
