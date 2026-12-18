/** Tiny DOM helpers shared by the renderers. */

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Build an element from an HTML string (one root). */
export function html(str) {
  const t = document.createElement('template');
  t.innerHTML = str.trim();
  return t.content.firstElementChild;
}

/**
 * Responsive <img>. image: { src, srcset?, sizes?, alt, width?, height? }.
 * Width/height prevent layout shift; lazy unless eager.
 */
export function img(image, { eager = false, className = '' } = {}) {
  if (!image?.src) return '';
  const attrs = [
    `src="${esc(image.src)}"`,
    image.srcset ? `srcset="${esc(image.srcset)}"` : '',
    image.sizes ? `sizes="${esc(image.sizes)}"` : '',
    `alt="${esc(image.alt || '')}"`,
    image.width ? `width="${image.width}"` : '',
    image.height ? `height="${image.height}"` : '',
    `loading="${eager ? 'eager' : 'lazy'}"`,
    'decoding="async"',
    className ? `class="${className}"` : '',
  ];
  return `<img ${attrs.filter(Boolean).join(' ')} />`;
}

/** A link only when there is a real destination; otherwise plain text. */
export function linkOrText(href, label, { className = '', external } = {}) {
  if (!href) return `<span class="${className}">${esc(label)}</span>`;
  const ext = external ?? /^https?:\/\//.test(href);
  return `<a class="${className}" href="${esc(href)}" data-cursor="link"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}${ext ? '<span class="visually-hidden"> (opens in a new tab)</span>' : ''}</a>`;
}
