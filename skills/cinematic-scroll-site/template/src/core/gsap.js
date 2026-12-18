import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);

/** One motion language for the whole site. Change it here, nowhere else. */
export const EASE = {
  out: 'expo.out', // arrivals
  inOut: 'power3.inOut', // state changes, travel
  in: 'power2.in', // departures
};
export const DUR = { fast: 0.35, base: 0.8, slow: 1.3 };

gsap.defaults({ ease: EASE.out, duration: DUR.base });
// Mobile URL-bar show/hide must not re-measure the whole page.
ScrollTrigger.config({ ignoreMobileResize: true });

const params = new URLSearchParams(location.search);
const rm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Reduced motion: every animation must have a static end state. */
export const prefersReducedMotion = () => rm.matches || params.has('still');

/** ?fine forces the mouse experience (QA in browsers that report a coarse pointer). */
export const isTouch = () => !params.has('fine') && window.matchMedia('(hover: none), (pointer: coarse)').matches;

export const isDebug = () => params.has('debug');

export { gsap, ScrollTrigger, SplitText };
