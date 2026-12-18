# QA checklist

Run every item before calling the site done. Fix, then re-run the affected items.

## 1. Static

- [ ] `npm run check` → 0 errors (warnings read and either fixed or explained)
- [ ] `npm run build` → succeeds; bundle: GSAP chunk ~49 KB gzip, app ≲ 25 KB gzip
- [ ] no `data-template-demo`, no demo wording, no lorem/TODO, no `href="#"`
- [ ] every spec has a source; unverified items listed in the README

## 2. Film

- [ ] loader shows real progress and exits; poster shows during load
- [ ] scrolling down plays, up rewinds, stopping holds the exact frame (no drift, no flicker)
- [ ] fast flick scrolling: no stutter pile-up, film catches up smoothly
- [ ] each section's copy arrives with the right footage; slices cover the film to its last frame
- [ ] pinned sections: film keeps moving, no jump at pin start/end
- [ ] resize window mid-page: film time and hotspots stay consistent
- [ ] video fails (rename the file temporarily): poster shows, page fully usable, no errors except the logged warning
- [ ] mobile uses the small encode (`__cinematic.controller.video.currentSrc` is a blob; `pickSource()` returns the small path)

## 3. Hotspots

For every hotspot:
- [ ] appears when the subject is fully visible, disappears before it leaves
- [ ] box hugs the subject through the whole window at 1440, 1024, 768 and 375 px widths
- [ ] hover: brackets expand, glow, tooltip (name + line), cursor "Discover"; tooltip flips near edges
- [ ] click and Enter/Space open the right panel; Escape closes; focus returns
- [ ] scroll position and film frame identical before, during and after the panel
- [ ] touch: tap 1 reveals, tap 2 opens, swipe on it scrolls the page
- [ ] nothing covers it (`document.elementFromPoint` at its centre returns the hotspot)

## 4. Interactions

- [ ] nav links scroll smoothly to the right section and highlight it; nav hides on fast scroll down, returns on scroll up
- [ ] menu (mobile): opens, traps focus, Escape closes, links work
- [ ] cards, discovery tabs (mouse + arrows), "Find it in the film", gallery items (lightbox), news links, footer links and subject buttons, back-to-top
- [ ] every CTA has a real destination
- [ ] custom cursor: states on links/buttons/cards/hotspots; native cursor over inputs; absent on touch

## 5. Responsive

- [ ] 1920, 1440, 1280, 1024, 768 (portrait tablet), 390/375 (phones), landscape phone
- [ ] no horizontal scroll (`document.documentElement.scrollWidth === innerWidth`)
- [ ] type never overflows (long brand words in the display size!)
- [ ] panels as bottom sheets on phones; usable with one thumb

## 6. Accessibility

- [ ] keyboard only: skip link, nav, every control reachable, visible focus everywhere
- [ ] screen reader names: hotspots, rail, tabs, dialog title
- [ ] `prefers-reduced-motion` (OS setting or `?still`): one frame per section, no entrances, content complete
- [ ] contrast checked on the brightest frames under text

## 7. Console and network

- [ ] console: no errors or warnings during a full scroll down and up, opening every panel
- [ ] network: film downloaded once; no 404s

## Testing in an automated or hidden browser

Agent browsers (embedded panes, headless tabs) often pause `requestAnimationFrame` while the pane is hidden, which freezes GSAP and the seek loop and looks like a broken site. Before concluding anything:

```js
// check
document.visibilityState; // 'hidden' → rAF is paused
// drive GSAP and the film manually while testing
window.__pump = setInterval(() => { const c = window.__cinematic; c?.gsap.ticker.tick(); c?.controller.tick(); }, 16);
```

Also:
- `?fine` forces the mouse path (custom cursor, hover tooltips, gallery pin) in browsers that report a coarse pointer.
- `?still` forces reduced motion. `?debug` shows hotspot boxes and the film time.
- Programmatic `window.scrollTo` may not emit a scroll event the trigger sees in a paused pane: call `ScrollTrigger.update()` after it.
- Useful probes:

```js
const { scroll, controller, ScrollTrigger } = window.__cinematic;
window.scrollTo(0, scroll.scrollForTime(10)); ScrollTrigger.update();
// after ~1.5 s
controller.time;                                   // ≈ 10
[...document.querySelectorAll('.hotspot.is-active')].map(h => h.getBoundingClientRect());
// monotonic mapping
const end = document.querySelector('.experience').offsetHeight - innerHeight;
Array.from({ length: 50 }, (_, i) => scroll.timeAt(end * i / 49)).every((t, i, a) => !i || t >= a[i - 1]);
```
