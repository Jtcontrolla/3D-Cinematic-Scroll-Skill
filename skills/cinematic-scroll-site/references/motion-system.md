# Motion system

GSAP 3.13+ (all plugins, including SplitText, are free) with ScrollTrigger, ScrollToPlugin and SplitText, registered once in `src/core/gsap.js`. One ease family, few durations, declarative attributes.

## 1. Language

| Token | Value | Use |
|---|---|---|
| `EASE.out` | `expo.out` | arrivals (most things) |
| `EASE.inOut` | `power3.inOut` | travel, state changes, scroll-to |
| `EASE.in` | `power2.in` | departures |
| `DUR.fast / base / slow` | 0.35 / 0.8 / 1.3 s | |
| scrub smoothing | 0.6 (film), `true` (reveals tied to scroll) | |

Rules: one primary motion per element (rise, unmask, unblur); stagger 0.03-0.1 s; nothing loops except the hotspot pulse, scroll cue and film grain; no elastic/bounce on content; motion never runs against the film's direction for no reason.

## 2. The film trigger

`initVideoScroll` creates one ScrollTrigger (`id: 'film-scrub'`) over `.experience` with `scrub: 0.6`, driving a proxy whose value is converted to film time per `data-video` slices and handed to `controller.setTarget()`. `invalidateOnRefresh` + `refreshPriority: -100` re-measure after resizes, font loads and pins. Do not create other triggers that touch the video.

## 3. Attribute API (src/animations/reveals.js, depth.js)

| Attribute | Effect |
|---|---|
| `data-dim="0.6"` | film overlay opacity while the section is on stage (also in reduced motion) |
| `data-split` | headline words rise out of line masks (SplitText, `aria: auto` keeps it readable) |
| `data-reveal` | block arrives out of a 12px blur; `data-reveal="up"`: simple rise |
| `data-depth="0.5"` | parallax relative to scroll (positive = slower); halved on touch |
| `data-count="1914"` | counter; `data-decimals`, `data-prefix`, `data-suffix` |
| `data-exit` | block lifts and fades as it leaves the top |
| `data-batch="group"` | cards rise in batches with a 12° tilt toward the viewer |
| `data-scale-in` | grows into place while scrolling (finale lines) |
| `data-rule` | hairline draws across |
| `.statement__line` with `data-text` | giant outline text fills solid as it scrolls |
| `data-tilt="6"` | 3D tilt toward the pointer (max degrees) with glare (`--gx/--gy`); children with `data-tilt-depth="30"` float above |
| `data-magnetic="0.3"` | button drifts toward the pointer, springs back |
| `data-cursor="link|button|card|hotspot"` + `data-cursor-label` | custom cursor state |

Prefer adding attributes to markup over writing new scripts. If a new effect is needed, add it to `reveals.js` as another attribute so it stays consistent.

## 4. Hero

`heroIntro` runs after the loader: film fades up from 1.12 scale, nav drops in, headline characters rise (SplitText chars with word masks), lead and CTAs follow, side note unblurs, rail and scroll cue appear. As the visitor scrolls, the hero copy lifts away (scrubbed).

## 5. Pinning

The gallery pins on desktop and translates its track horizontally (`containerAnimation` drives inner image drift). Rules for any pinned section:
- create pins before or during boot so the film trigger (lower priority) measures after them,
- `invalidateOnRefresh: true` and function-based `end`,
- disable on touch, narrow screens and reduced motion (`gsap.matchMedia`) with a native fallback (scroll-snap row),
- a pinned section still has its own `data-video` slice; the pin spacer is measured, so the film keeps moving while pinned.

## 6. Lightweight 3D (no Three.js)

- `perspective` on containers (modal: 1600px), `transformPerspective` on tilting cards.
- Layered depth: `data-tilt-depth` children translate in Z.
- Panel entrance: `rotateY -8° → 0` with x offset, from the right.
- Batches: `rotateX 12° → 0` as cards rise.
- Parallax layers over the film with `data-depth`.
- Keep 3D subtle (≤ 8° tilt). It should feel like depth, not like a gimmick.

## 7. Cursor

`initCursor` (desktop only): ring follows with 0.45 s lag via `gsap.quickTo`, dot follows almost exactly; `mix-blend-mode: difference` on the dot keeps it visible on any frame. States from the nearest `[data-cursor]`. The native cursor returns over inputs. Hidden entirely on touch (`isTouch()`), and `?fine` forces it on for QA in emulated browsers.

## 8. Performance rules

- Animate only `transform`, `opacity`, `filter` (sparingly), `clip-path`. Never top/left/width in scroll animations (hotspot boxes are the exception: they are absolutely positioned percentages updated per seek, which is cheap).
- `gsap.quickTo` for pointer-driven values; one rAF for proximity checks.
- `will-change` only on split words/chars and the gallery track.
- Blur is expensive over video: `.is-slow-seek` (set by the controller when seeks average > 220 ms) lowers backdrop blur automatically.
- Kill and revert everything you create (`gsap.context`, `mm.revert()`, `split.revert()`), especially in frameworks.

## 9. Reduced motion

`prefersReducedMotion()` (also `?still` for testing): the film shows one representative frame per section (no scrubbing), entrances are skipped, counters show final values, cursor lag is removed, pins are off, CSS animations stop. All content and interactions remain.
