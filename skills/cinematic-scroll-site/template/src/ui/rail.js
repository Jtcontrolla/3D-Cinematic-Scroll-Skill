import { esc } from './dom.js';
import { scrollToY } from './navigation.js';

/**
 * Chapter rail: a vertical progress line for the film with each chapter as a
 * stop. Driven by the frame on screen (controller time), not raw scroll.
 * Clicking a stop flies to that moment of the film.
 */
export function initRail({ el, controller, chapters, scrollForTime }) {
  const fill = el.querySelector('.rail__fill');
  const time = el.querySelector('.rail__time');
  const list = el.querySelector('.rail__stops');
  let duration = controller.duration || 1;

  list.innerHTML = chapters
    .map((c, i) => `
      <li style="--pos:${(c.t / duration) * 100}%">
        <button type="button" class="rail__stop" data-t="${c.t}" data-cursor="link" aria-label="Go to ${esc(c.name)}">
          <span class="rail__dot" aria-hidden="true"></span>
          <span class="rail__label"><span class="rail__n">${String(i + 1).padStart(2, '0')}</span>${esc(c.name)}</span>
        </button>
      </li>`)
    .join('');

  const buttons = [...list.querySelectorAll('.rail__stop')];
  buttons.forEach((b) => b.addEventListener('click', () => scrollToY(scrollForTime(Number(b.dataset.t) + 0.05))));

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let current = -1;

  const unsubscribe = controller.subscribe((t, d) => {
    duration = d || duration;
    fill.style.transform = `scaleY(${Math.min(1, t / duration)})`;
    time.textContent = fmt(t);
    let idx = 0;
    chapters.forEach((c, i) => { if (t >= c.t - 0.01) idx = i; });
    if (idx === current) return;
    current = idx;
    buttons.forEach((b, i) => {
      b.classList.toggle('is-current', i === idx);
      b.classList.toggle('is-passed', i < idx);
      if (i === idx) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  });

  return { destroy: unsubscribe };
}
