import { gsap, ScrollTrigger, EASE, isTouch, prefersReducedMotion } from '../core/gsap.js';
import { esc, img, linkOrText } from '../ui/dom.js';

/**
 * Renderers for the data-driven sections. Static, SEO-relevant copy lives in
 * index.html; lists that come from content/*.js are rendered here.
 */

/* ------------------------------------------------------------ showcase */
export function renderShowcase({ list, subjects, onOpen }) {
  list.innerHTML = subjects
    .map((s, i) => `
      <li class="card" data-batch="showcase" data-tilt="6" data-cursor="card" data-cursor-label="Discover">
        <div class="card__media" data-tilt-depth="20">${img(s.image, { className: 'card__img' })}</div>
        <div class="card__body" data-tilt-depth="40">
          <p class="card__index">${String(i + 1).padStart(2, '0')}</p>
          ${s.kicker ? `<p class="eyebrow">${esc(s.kicker)}</p>` : ''}
          <h3 class="card__title">${esc(s.name)}</h3>
          ${s.tagline ? `<p class="card__text">${esc(s.tagline)}</p>` : ''}
          <button type="button" class="card__cta" data-open="${esc(s.id)}">
            Discover ${esc(s.name)} <span aria-hidden="true">→</span>
          </button>
        </div>
        <span class="card__glare" aria-hidden="true"></span>
      </li>`)
    .join('');
  // The whole card is clickable; the real button keeps it accessible.
  list.querySelectorAll('.card').forEach((card) => {
    const btn = card.querySelector('[data-open]');
    btn.addEventListener('click', (e) => { e.stopPropagation(); onOpen(btn.dataset.open, btn); });
    card.addEventListener('click', () => onOpen(btn.dataset.open, btn));
  });
}

/* ------------------------------------------------------------ discover */
/**
 * Interactive discovery: a tab list of subjects with a live preview, and two
 * ways in: the detail panel, or flying the film to the moment the subject
 * appears (where its hotspot is waiting).
 */
export function renderDiscover({ root, subjects, onOpen, onFly }) {
  const tabs = root.querySelector('.discover__tabs');
  const view = root.querySelector('.discover__view');

  tabs.innerHTML = subjects
    .map((s, i) => `
      <button type="button" role="tab" class="discover__tab" id="tab-${esc(s.id)}" aria-controls="discover-view"
        aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-id="${esc(s.id)}" data-cursor="link">
        <span class="discover__n">${String(i + 1).padStart(2, '0')}</span>
        <span class="discover__name">${esc(s.name)}</span>
      </button>`)
    .join('');
  view.id = 'discover-view';
  view.setAttribute('role', 'tabpanel');

  const buttons = [...tabs.querySelectorAll('[role="tab"]')];
  const byId = Object.fromEntries(subjects.map((s) => [s.id, s]));

  function show(id, animate = true) {
    const s = byId[id];
    buttons.forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    view.setAttribute('aria-labelledby', `tab-${id}`);
    const specs = (s.specs || []).filter((x) => x.value != null && x.value !== '').slice(0, 3);
    const render = () => {
      view.innerHTML = `
        <div class="discover__media">${img(s.image, { className: 'discover__img' })}</div>
        <div class="discover__copy">
          ${s.kicker ? `<p class="eyebrow">${esc(s.kicker)}</p>` : ''}
          <h3 class="discover__title">${esc(s.name)}</h3>
          ${s.tagline ? `<p class="discover__tagline">${esc(s.tagline)}</p>` : ''}
          ${specs.length ? `<dl class="specs specs--compact">${specs.map((x) => `
            <div class="specs__row"><dt>${esc(x.label)}</dt><dd>${esc(x.value)}${x.unit ? ` <span class="specs__unit">${esc(x.unit)}</span>` : ''}</dd></div>`).join('')}
          </dl>` : ''}
          <div class="discover__actions">
            <button type="button" class="btn btn--solid" data-act="open" data-cursor="button" data-magnetic="0.25">Full details</button>
            ${Number.isFinite(s.time) ? '<button type="button" class="btn btn--glass" data-act="fly" data-cursor="button">Find it in the film</button>' : ''}
          </div>
        </div>`;
      view.querySelector('[data-act="open"]').addEventListener('click', (e) => onOpen(s.id, e.currentTarget));
      view.querySelector('[data-act="fly"]')?.addEventListener('click', () => onFly(s));
    };
    if (!animate || prefersReducedMotion()) { render(); return; }
    gsap.to(view, {
      autoAlpha: 0, y: 12, duration: 0.25, ease: EASE.in, overwrite: true,
      onComplete: () => {
        render();
        gsap.fromTo(view, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7 });
        gsap.fromTo(view.querySelector('.discover__img'), { scale: 1.08 }, { scale: 1, duration: 1.2 });
      },
    });
  }

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => show(b.dataset.id));
    b.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in keys) {
        e.preventDefault();
        const next = buttons[(i + keys[e.key] + buttons.length) % buttons.length];
        next.focus();
        show(next.dataset.id);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const next = e.key === 'Home' ? buttons[0] : buttons[buttons.length - 1];
        next.focus();
        show(next.dataset.id);
      }
    });
  });

  if (subjects.length) show(subjects[0].id, false);
}

/* ------------------------------------------------------------ gallery */
/**
 * Desktop: the section pins and the track travels horizontally with scroll.
 * Touch / narrow / reduced motion: a native swipeable row with scroll-snap.
 * Each frame opens a larger view.
 */
export function renderGallery({ root, items, onOpen }) {
  const track = root.querySelector('.gallery__track');
  track.innerHTML = items
    .map((it, i) => `
      <li class="gallery__item">
        <button type="button" class="gallery__btn" data-i="${i}" data-cursor="card" data-cursor-label="View"
          aria-label="View larger: ${esc(it.title)}">
          <span class="gallery__frame">${img(it.image, { className: 'gallery__img' })}</span>
        </button>
        <p class="gallery__caption"><span>${String(i + 1).padStart(2, '0')}</span> ${esc(it.title)}</p>
      </li>`)
    .join('');
  track.querySelectorAll('.gallery__btn').forEach((b) => b.addEventListener('click', () => onOpen(items[Number(b.dataset.i)], b)));

  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px) and (prefers-reduced-motion: no-preference)', () => {
    if (isTouch()) return undefined;
    root.classList.add('is-pinned');
    const distance = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });
    // Frames drift inside their masks for depth.
    const drift = gsap.utils.toArray(track.querySelectorAll('.gallery__img')).map((im) =>
      gsap.fromTo(im, { xPercent: -8 }, {
        xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: im.closest('.gallery__item'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      })
    );
    return () => {
      root.classList.remove('is-pinned');
      drift.forEach((d) => d.kill());
      tween.kill();
    };
  });
  return { destroy: () => mm.revert() };
}

/* ------------------------------------------------------------ news */
export function renderNews({ list, items }) {
  const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  list.innerHTML = items
    .map((n) => `
      <li class="news-card glass" data-batch="news" data-tilt="4"${n.href ? ' data-cursor="card" data-cursor-label="Read"' : ''}>
        <p class="news-card__meta"><time datetime="${esc(n.date)}">${fmt.format(new Date(`${n.date}T12:00:00`))}</time>${n.tag ? ` · ${esc(n.tag)}` : ''}</p>
        <h3 class="news-card__title">${n.href ? `<a href="${esc(n.href)}" class="stretched">${esc(n.title)}</a>` : esc(n.title)}</h3>
        <p class="news-card__text">${esc(n.summary)}</p>
        ${n.href ? '<span class="news-card__more" aria-hidden="true">Read →</span>' : ''}
      </li>`)
    .join('');
}

/* ------------------------------------------------------------ footer */
export function renderFooter({ root, contact, social, subjects, onOpen }) {
  const year = root.querySelector('.footer__year');
  if (year) year.textContent = new Date().getFullYear();

  const lines = [
    contact.email && linkOrText(`mailto:${contact.email}`, contact.email, { className: 'footer__link', external: false }),
    contact.phone && linkOrText(`tel:${contact.phone.replace(/\s+/g, '')}`, contact.phone, { className: 'footer__link', external: false }),
    contact.address && `<span>${esc(contact.address)}</span>`,
  ].filter(Boolean);
  const contactEl = root.querySelector('.footer__contact');
  if (contactEl) {
    if (lines.length) contactEl.innerHTML = lines.map((l) => `<li>${l}</li>`).join('');
    else contactEl.closest('.footer__col')?.remove();
  }

  const socialEl = root.querySelector('.footer__social');
  if (socialEl) {
    if (social.length) socialEl.innerHTML = social.map((s) => `<li>${linkOrText(s.href, s.label, { className: 'footer__link' })}</li>`).join('');
    else socialEl.closest('.footer__col')?.remove();
  }

  const subjectsEl = root.querySelector('.footer__subjects');
  if (subjectsEl) {
    subjectsEl.innerHTML = subjects
      .map((s) => `<li><button type="button" class="footer__link" data-open="${esc(s.id)}" data-cursor="link">${esc(s.name)}</button></li>`)
      .join('');
    subjectsEl.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => onOpen(b.dataset.open, b)));
  }
}

/** Refresh ScrollTrigger once late content (images, fonts) changes layout. */
export function refreshOnLoad() {
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
