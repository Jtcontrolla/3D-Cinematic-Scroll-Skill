import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap.js';

/**
 * Maps page scroll onto film time with GSAP ScrollTrigger.
 *
 * Every section inside the experience root declares the slice of the film
 * it owns:
 *
 *   <section data-video="8,14">   film runs from 8 s to 14 s across this section
 *   <section data-video="14">     film holds on 14 s across this section
 *
 * A section's scroll distance (its top reaching the viewport top, to the next
 * [data-video] section doing the same) maps linearly onto its slice, so copy
 * and footage stay choreographed at any section height. Sections without
 * data-video belong to the slice above them.
 *
 * One ScrollTrigger with `scrub` drives a proxy value: scrolling down plays,
 * scrolling up reverses, stopping freezes on the exact frame. The proxy is
 * converted to seconds and handed to the VideoController. Nothing else
 * touches video.currentTime.
 *
 * refreshPriority -100 makes this trigger measure *after* every pinned
 * section has added its pin spacing, so pinned sections get the right slice.
 */
export function initVideoScroll({ controller, root, scrub = 0.6 }) {
  const sections = [...root.querySelectorAll('[data-video]')];
  if (!sections.length) console.warn('[film] no [data-video] sections found inside', root);

  let table = [];
  let total = 1;

  const parse = (sec) => {
    const [a, b] = sec.dataset.video.split(',').map((n) => Number(n.trim()));
    return [a, Number.isFinite(b) ? b : a];
  };

  // A pinned section is wrapped in a .pin-spacer; measure the spacer, whose
  // position does not change while the section itself is fixed.
  const box = (el) => (el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el);
  const docTop = (el) => box(el).getBoundingClientRect().top + window.scrollY;

  function build() {
    const rootTop = docTop(root);
    total = Math.max(1, root.offsetHeight - window.innerHeight);
    table = sections.map((sec) => {
      const [t0, t1] = parse(sec);
      return { sec, t0, t1, y0: docTop(sec) - rootTop, y1: 0 };
    });
    // The last section's top only reaches the viewport top at the very end of
    // the page, which would leave its slice no scroll distance. Let it play
    // while it rises into view instead.
    const last = table[table.length - 1];
    if (last && table.length > 1 && total - last.y0 < window.innerHeight * 0.5) {
      last.y0 = Math.max(table[table.length - 2].y0 + 1, Math.min(last.y0, total) - window.innerHeight);
    }
    table.forEach((row, i) => { row.y1 = i < table.length - 1 ? table[i + 1].y0 : total; });
    return total;
  }

  function timeAt(y) {
    if (!table.length) return 0;
    const row = table.find((r) => y < r.y1) || table[table.length - 1];
    const p = Math.min(1, Math.max(0, (y - row.y0) / Math.max(1, row.y1 - row.y0)));
    // Reduced motion: each section shows one representative frame, no scrubbing.
    if (prefersReducedMotion()) return row.t0 + (row.t1 - row.t0) * 0.5;
    return row.t0 + (row.t1 - row.t0) * p;
  }

  /** Inverse: the document scroll position at which the film shows time t. */
  function scrollForTime(t) {
    if (!table.length) build();
    const rootTop = docTop(root);
    const row = table.find((r) => t >= Math.min(r.t0, r.t1) && t <= Math.max(r.t0, r.t1)) || table[table.length - 1];
    const p = (t - row.t0) / (row.t1 - row.t0 || 1);
    return rootTop + row.y0 + (row.y1 - row.y0) * Math.min(1, Math.max(0, p));
  }

  const proxy = { y: 0 };
  build();

  const tween = gsap.to(proxy, {
    y: () => build(), // re-measured on every refresh (resize, fonts, images)
    ease: 'none',
    scrollTrigger: {
      id: 'film-scrub',
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: prefersReducedMotion() ? true : scrub,
      invalidateOnRefresh: true,
      refreshPriority: -100,
    },
    onUpdate: () => controller.setTarget(timeAt(proxy.y)),
  });

  controller.setTarget(timeAt(window.scrollY));

  return {
    scrollForTime,
    timeAt,
    refresh: () => ScrollTrigger.refresh(),
    destroy: () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    },
  };
}

/**
 * Computes the rendered box of the object-fit: cover film and applies the
 * same geometry to the hotspot stage, so percentage coordinates measured on
 * the video frame land on the same pixels at every screen size.
 *
 * setFocus(x 0..1) pans the crop horizontally on portrait screens, so a
 * subject near the edge of a 16:9 frame stays visible on a phone.
 */
export function createCoverLayout({ video, stage, aspect = 16 / 9 }) {
  let focus = 0.5;
  let current = 0.5;
  let box = { w: 0, h: 0, x: 0, y: 0 };
  let raf = 0;
  const frame = video.parentElement;

  function measure() {
    const vw = frame.clientWidth || window.innerWidth;
    const vh = frame.clientHeight || window.innerHeight;
    const h = Math.max(vw / aspect, vh);
    const w = h * aspect;
    box = { w, h, x: (vw - w) * current, y: (vh - h) / 2 };
    stage.style.width = `${w}px`;
    stage.style.height = `${h}px`;
    stage.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
    video.style.objectPosition = `${current * 100}% 50%`;
  }

  function animate() {
    raf = 0;
    const d = focus - current;
    if (Math.abs(d) < 0.001) { current = focus; measure(); return; }
    current += d * 0.08;
    measure();
    raf = requestAnimationFrame(animate);
  }

  function setFocus(x) {
    const cropped = frame.clientWidth / frame.clientHeight < aspect * 0.8;
    const next = cropped ? Math.min(1, Math.max(0, x)) : 0.5;
    if (next === focus) return;
    focus = next;
    if (!raf) raf = requestAnimationFrame(animate);
  }

  const onResize = () => measure();
  window.addEventListener('resize', onResize, { passive: true });
  measure();

  return {
    setFocus,
    measure,
    get box() { return box; },
    destroy: () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    },
  };
}
