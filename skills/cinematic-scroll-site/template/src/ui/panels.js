import { gsap } from '../core/gsap.js';
import { esc, html, img } from './dom.js';

/**
 * Detail panel for a subject (a vehicle, product, room, piece...).
 * Renders only what exists: specifications without a value are skipped,
 * and when none are verified the panel says so instead of inventing them.
 *
 * actions: { onFly(subject), onCta(cta, subject) }
 */
export function createSubjectPanel(subject, { onFly } = {}) {
  const images = [subject.image, ...(subject.gallery || [])].filter((i) => i?.src);
  const specs = (subject.specs || []).filter((s) => s.value !== null && s.value !== undefined && s.value !== '');

  const el = html(`
    <article class="panel">
      ${images.length ? `
      <figure class="panel__media" data-stagger>
        <div class="panel__frame">${img(images[0], { eager: true, className: 'panel__img' })}</div>
        ${images.length > 1 ? `
        <div class="panel__thumbs" role="group" aria-label="Images of ${esc(subject.name)}">
          ${images.map((im, i) => `
            <button type="button" class="panel__thumb${i === 0 ? ' is-current' : ''}" data-i="${i}" data-cursor="link"
              aria-label="Show image ${i + 1} of ${images.length}" aria-pressed="${i === 0}">
              ${img(im)}
            </button>`).join('')}
        </div>` : ''}
      </figure>` : ''}

      <header class="panel__head">
        ${subject.kicker ? `<p class="eyebrow" data-stagger>${esc(subject.kicker)}</p>` : ''}
        <h2 class="panel__title" data-stagger>${esc(subject.name)}</h2>
        ${subject.tagline ? `<p class="panel__tagline" data-stagger>${esc(subject.tagline)}</p>` : ''}
      </header>

      ${subject.description ? `<p class="panel__text" data-stagger>${esc(subject.description)}</p>` : ''}

      <section class="panel__specs" data-stagger aria-label="Specifications">
        ${specs.length ? `
        <dl class="specs">
          ${specs.map((s) => `
            <div class="specs__row">
              <dt>${esc(s.label)}</dt>
              <dd>${esc(s.value)}${s.unit ? ` <span class="specs__unit">${esc(s.unit)}</span>` : ''}</dd>
            </div>`).join('')}
        </dl>
        ${subject.specsNote ? `<p class="panel__note">${esc(subject.specsNote)}</p>` : ''}` : `
        <p class="panel__note">${esc(subject.specsNote || 'Specifications are published once confirmed by the manufacturer.')}</p>`}
      </section>

      <div class="panel__actions" data-stagger>
        ${(subject.ctas || []).map((c, i) => c.href ? `
          <a class="btn ${i === 0 ? 'btn--solid' : 'btn--glass'}" href="${esc(c.href)}" data-cursor="button"
            ${/^https?:/.test(c.href) ? 'target="_blank" rel="noopener"' : 'data-close-panel'}>${esc(c.label)}</a>` : '').join('')}
        ${Number.isFinite(subject.time) && onFly ? `
          <button type="button" class="btn btn--ghost" data-fly data-cursor="link">
            See it in the film <span aria-hidden="true">→</span>
          </button>` : ''}
      </div>
    </article>`);

  // Thumbnail gallery: crossfade the main image.
  const main = el.querySelector('.panel__img');
  el.querySelectorAll('.panel__thumb').forEach((b) => {
    b.addEventListener('click', () => {
      const im = images[Number(b.dataset.i)];
      el.querySelectorAll('.panel__thumb').forEach((t) => {
        const on = t === b;
        t.classList.toggle('is-current', on);
        t.setAttribute('aria-pressed', String(on));
      });
      gsap.to(main, {
        autoAlpha: 0, duration: 0.25, ease: 'power2.in',
        onComplete: () => {
          main.src = im.src;
          main.srcset = im.srcset || '';
          main.alt = im.alt || '';
          gsap.to(main, { autoAlpha: 1, duration: 0.5 });
        },
      });
    });
  });

  el.querySelector('[data-fly]')?.addEventListener('click', () => onFly(subject));
  return el;
}

/** Large image view for the gallery. */
export function createMediaPanel(item) {
  return html(`
    <figure class="media-panel">
      ${img(item.image || item, { eager: true, className: 'media-panel__img' })}
      <figcaption class="media-panel__caption">
        <h2 class="media-panel__title">${esc(item.title || item.alt || '')}</h2>
        ${item.caption ? `<p>${esc(item.caption)}</p>` : ''}
      </figcaption>
    </figure>`);
}
