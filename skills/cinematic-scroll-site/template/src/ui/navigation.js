import { gsap, ScrollTrigger, EASE, prefersReducedMotion } from '../core/gsap.js';

/** Smooth scroll to a document y (or an element id). */
export function scrollToY(y, { duration } = {}) {
  const d = duration ?? Math.min(2.4, 0.8 + Math.abs(y - window.scrollY) / 6000);
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: prefersReducedMotion() ? 0 : d, ease: EASE.inOut });
}

export function scrollToSection(id) {
  const target = document.getElementById(id);
  if (!target) return false;
  const box = target.parentElement?.classList.contains('pin-spacer') ? target.parentElement : target;
  scrollToY(box.getBoundingClientRect().top + window.scrollY);
  return true;
}

/**
 * Floating glass navigation + full-screen menu overlay.
 * - glass background appears once the page moves
 * - current section highlighted (aria-current)
 * - menu: focus trapped, Escape closes, focus returns to the toggle
 * - every in-page link on the page scrolls smoothly
 */
export function initNavigation({ nav, menu }) {
  const toggle = nav.querySelector('.nav__toggle');
  const items = menu.querySelectorAll('.menu__item, .menu__aside > *');
  let open = false;

  const scrolled = ScrollTrigger.create({
    start: 40,
    end: 'max',
    onToggle: (self) => nav.classList.toggle('is-scrolled', self.isActive),
  });

  // Hide on scroll down, reveal on scroll up.
  const hide = ScrollTrigger.create({
    start: 'top -200',
    end: 'max',
    onUpdate: (self) => {
      if (!open) nav.classList.toggle('is-hidden', self.direction === 1 && self.getVelocity() > 50);
    },
  });

  const links = [...nav.querySelectorAll('.nav__link')];
  const sectionTriggers = links.map((link) => {
    const sec = document.getElementById(link.getAttribute('href').slice(1));
    if (!sec) return null;
    return ScrollTrigger.create({
      trigger: sec,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        link.classList.toggle('is-current', self.isActive);
        if (self.isActive) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      },
    });
  });

  const tl = gsap.timeline({ paused: true, defaults: { ease: EASE.out } });
  tl.set(menu, { autoAlpha: 1 })
    .fromTo(menu.querySelector('.menu__bg'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: EASE.inOut })
    .fromTo(items, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.8 }, '-=0.45');

  const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };

  function setOpen(next) {
    if (next === open) return;
    open = next;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    nav.classList.remove('is-hidden');
    document.documentElement.classList.toggle('is-locked', open);
    if (open) {
      menu.hidden = false;
      menu.removeAttribute('inert');
      prefersReducedMotion() ? tl.progress(1) : tl.timeScale(1).play();
      document.addEventListener('keydown', onKey);
      requestAnimationFrame(() => menu.querySelector('.menu__item a')?.focus());
    } else {
      document.removeEventListener('keydown', onKey);
      menu.setAttribute('inert', '');
      const done = () => { menu.hidden = true; };
      if (prefersReducedMotion()) { tl.progress(0); done(); } else { tl.timeScale(1.6).reverse().then(done); }
      toggle.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', () => setOpen(!open));

  // Focus trap: the open menu plus the toggle button.
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a, button')];
    if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); toggle.focus(); }
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); toggle.focus(); }
  });
  toggle.addEventListener('keydown', (e) => {
    if (!open || e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a, button')];
    e.preventDefault();
    (e.shiftKey ? f[f.length - 1] : f[0])?.focus();
  });

  // Smooth in-page anchors, everywhere.
  const onClick = (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1);
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    const wasOpen = open;
    if (wasOpen) setOpen(false);
    setTimeout(() => {
      scrollToSection(id);
      history.replaceState(null, '', `#${id}`);
    }, wasOpen ? 350 : 0);
  };
  document.addEventListener('click', onClick);

  return {
    close: () => setOpen(false),
    destroy() {
      scrolled.kill();
      hide.kill();
      sectionTriggers.forEach((t) => t?.kill());
      tl.kill();
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    },
  };
}
