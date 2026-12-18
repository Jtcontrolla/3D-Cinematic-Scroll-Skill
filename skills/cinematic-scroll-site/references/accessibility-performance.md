# Accessibility and performance

## Accessibility (WCAG 2.2 AA)

Built into the template; keep it when adapting:

- **Skip link** to `#main`; landmarks (`header`, `nav`, `main`, `footer`, `aside` for the rail); one `h1`.
- **The film is decorative** (`aria-hidden="true"` on `.film`). Everything it shows that matters exists as text: subjects are reachable as cards, discovery tabs and footer buttons, not only as hotspots.
- **Hotspots:** `<button>` with an accessible name (`"Aster. Tagline. Open details"`); focusable only while visible; focus shows the tooltip; the group is labelled ("Subjects in the film").
- **Panels:** `role="dialog"`, `aria-modal`, labelled by their heading, focus moves in, Tab is trapped, Escape and backdrop close, focus returns to the opener.
- **Menu:** `aria-expanded`/`aria-controls` on the toggle, `inert` when closed, focus trap, Escape closes.
- **Discovery tabs:** `role="tablist"`/`tab`/`tabpanel`, roving tabindex, arrows/Home/End.
- **Current location:** `aria-current` on the active nav link and rail chapter.
- **Contrast:** 4.5:1 body, 3:1 large text and UI, checked over the darkest and brightest frames behind the text (use `data-dim` and glass).
- **Targets:** 44×44px minimum (buttons, rail dots have 14px visual + padding; increase if the brand's rail gets denser).
- **Reduced motion:** see motion-system.md. Test with the OS setting and `?still`.
- **Split text:** SplitText with `aria: 'auto'` keeps the original text for screen readers.
- **Links that open new tabs** announce it (visually hidden text).
- **No information by colour alone, no auto-playing sound, no flashing content (> 3 flashes/s).**

## Performance (Core Web Vitals)

Targets: LCP < 2.5 s, CLS < 0.1, INP < 200 ms on a mid-range phone over 4G.

- **LCP:** the poster is the LCP image; preload it with `fetchpriority="high"`, keep it < 200 KB WebP. The loader is plain HTML/CSS so it paints immediately.
- **The film:** desktop ≤ ~15 MB, mobile ≤ ~5 MB; the lighter source on touch/narrow screens; blob download with real progress; streaming fallback on timeout (20 s default); poster fallback on failure.
- **CLS:** width/height on every image, fixed aspect boxes for media, fonts with `display=swap` and metric-compatible fallbacks, `scrollbar-gutter: stable`.
- **INP:** pointer handlers are passive and batched with `quickTo`/rAF; no layout reads in scroll handlers except the cheap hotspot rect for proximity.
- **JS:** GSAP in its own chunk (~49 KB gzip), app code ~15 KB gzip. No other runtime dependencies. No Three.js.
- **CSS:** one file; `backdrop-filter` limited to real glass surfaces; lighter blur on slow devices (`.is-slow-seek`).
- **Images:** WebP/AVIF at 640 and 1280 widths with `srcset`/`sizes`; lazy below the fold.
- **Fonts:** at most 2 families, only used weights/axes; self-host for production if possible.
- **Caching:** hashed assets from Vite; serve `/media/*` with long cache headers and `Accept-Ranges` (any static host does).

Measure with Lighthouse (mobile) on the production build (`npm run build && npm run preview`), not the dev server.
