import { gsap, SplitText, EASE, prefersReducedMotion } from '../core/gsap.js';

/** Hero entrance: film fades up, headline rises letter by letter, then copy and actions. */
export function heroIntro(hero, video) {
  const title = hero.querySelector('.hero__title');
  const reduced = prefersReducedMotion();
  const split = reduced ? null : SplitText.create(title, { type: 'words,chars', charsClass: 'char', wordsClass: 'word', mask: 'words', aria: 'auto' });

  const tl = gsap.timeline({ defaults: { ease: EASE.out } });
  tl.fromTo(video, { autoAlpha: 0, scale: 1.12 }, { autoAlpha: 1, scale: 1, duration: reduced ? 0.01 : 2.6, ease: 'power2.out' }, 0);
  tl.fromTo('.nav', { autoAlpha: 0, y: -20 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.6);
  if (split) tl.fromTo(split.chars, { yPercent: 120, rotate: 5 }, { yPercent: 0, rotate: 0, stagger: 0.03, duration: 1.2 }, 0.45);
  tl.fromTo(hero.querySelectorAll('.hero__eyebrow, .hero__lead'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1 }, 1);
  tl.fromTo(hero.querySelectorAll('.hero__ctas > *'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 1 }, 1.2);
  tl.fromTo(hero.querySelectorAll('.hero__meta'), { autoAlpha: 0, x: 30, filter: 'blur(8px)' }, { autoAlpha: 1, x: 0, filter: 'blur(0px)', duration: 1.1, clearProps: 'filter' }, 1.5);
  tl.fromTo(['.rail', '.hero__scroll'], { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 1.8);
  if (reduced) tl.progress(1);
  return tl;
}
