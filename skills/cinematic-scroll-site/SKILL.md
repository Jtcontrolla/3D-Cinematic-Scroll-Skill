---
name: cinematic-scroll-site
description: Build premium, cinematic, scroll-driven websites where one fixed full-screen video is scrubbed by scroll with GSAP ScrollTrigger (scroll down plays, scroll up rewinds, stop freezes the exact frame), with interactive hotspots that track subjects inside the video, glassmorphism panels, a custom cursor, layered CSS 3D depth and section choreography. Use when the user wants an immersive or "3D cinematic" landing page, a digital showroom, a scroll-controlled or scroll-scrubbed video site, a product or brand experience built around footage, clickable objects inside a video, or asks for an Apple/automotive/luxury-style scroll experience, for any industry (cars, fashion, real estate, architecture, hospitality, tech hardware, fitness, watches, yachts, events). Works greenfield (Vite + vanilla JS + GSAP starter) or inside an existing React, Next.js, Vue, Svelte or Astro project.
---

# Cinematic Scroll Site

Build a website that feels like a film the visitor directs with their scroll: one continuous video fixed behind the page, scrubbed frame-accurately by scroll, with content choreographed to the footage and subjects inside the footage that can be hovered, tapped and opened. The result should read as a world-class brand showroom, never as a template.

The brand, industry and assets change every time. The engine, the craft rules and the quality bar do not.

## What ships

1. **One film, one controller.** A single `<video>` fixed full-screen behind all content. A single `VideoController` is the source of truth for time. Scroll sets a target; the controller seeks; everything that must line up with the picture (hotspots, progress rail) subscribes to the frame actually on screen, never to scroll.
2. **Scroll-scrubbed playback with GSAP ScrollTrigger.** Down plays, up rewinds, stopping freezes on the exact frame. Each section owns a slice of film time through `data-video="t0,t1"`.
3. **Interactive subjects inside the video.** Hotspot buttons positioned in percentages of the video frame, visible only while their subject is on screen, following it through interpolated keyframes. Hover: glow, tracking frame, tooltip, custom cursor state. Click or tap: a glassmorphism panel with name, description, images, verified specs and CTAs. Opening and closing never moves the scroll position or the frame.
4. **Premium art direction.** Monochrome by default (black, white, greys), refined typography, generous space, one glass recipe, restrained gradients, cinematic transitions, a custom cursor, CSS-transform depth (no Three.js).
5. **A complete page.** Cinematic hero, brand introduction, showcase, engineering/technology, performance highlights, interactive discovery, story, gallery, news, finale, footer. No placeholder sections, no dead links, no invented facts.
6. **Production quality.** Responsive (desktop, tablet, phone), keyboard and screen-reader accessible, reduced-motion alternative, SEO metadata and semantic HTML, fast loading, zero console errors, tested.

## Resources in this skill

| Path | Use |
|---|---|
| `template/` | Working starter (Vite + vanilla JS + GSAP). Scaffold it, then replace the demo content. |
| `scripts/scaffold.mjs` | Copies the template and project scripts into a folder. `--demo` renders a placeholder film. |
| `scripts/inspect-assets.mjs` | Inventory of the supplied assets (videos, images, logos, fonts, docs) with scrub-readiness. |
| `scripts/extract-frames.mjs` | Gridded, time-stamped frames and contact sheets: how you *see* the film and measure hotspots. |
| `scripts/prepare-video.mjs` | Encodes the film for scrubbing (short GOP, no B-frames, no audio, faststart) in two sizes, plus poster and stills. |
| `scripts/check-site.mjs` | Static QA: demo leftovers, slices vs. duration, hotspot validity and visibility, dead links, alt text, SEO basics. |
| `scripts/make-demo-film.mjs` | 36 s synthetic film whose subjects match the template's hotspots exactly (test bench). |
| `references/design-direction.md` | Palette, type pairings, glass, layout, the anti-template rules. **Read before styling.** |
| `references/film-and-storyboard.md` | Studying footage, encoding, slicing the film into beats, content vs. stage beats. |
| `references/hotspots.md` | Finding subjects, measuring keyframes, tooltip and panel behaviour, mobile. |
| `references/motion-system.md` | GSAP/ScrollTrigger patterns, the attribute API, cursor, depth, pinning. |
| `references/content-and-seo.md` | Section blueprint, copy voice, verified-facts policy, metadata, structured data. |
| `references/accessibility-performance.md` | A11y requirements, reduced motion, Core Web Vitals, media budgets. |
| `references/framework-integration.md` | Porting the engine into React/Next.js, Vue/Nuxt, Svelte, Astro. |
| `references/qa-checklist.md` | The full test pass, including how to test in a hidden or headless browser. |
| `references/troubleshooting.md` | Symptoms → causes → fixes. |
| `references/brief-template.md` | A fill-in brief the user can reuse for the next site. |

Scripts are plain Node (18+) with no dependencies; video scripts need FFmpeg on PATH (or `FFMPEG_PATH` / `FFPROBE_PATH`). Run skill scripts as `node <this-skill-dir>/scripts/<name>.mjs`. After scaffolding, the project has its own copies in `scripts/` and npm aliases (`npm run check`, `npm run video`, `npm run frames`, `npm run demo-film`).

## Workflow

Follow the phases in order. Do not skip phase 1: the whole design is built around what the assets actually show.

### Phase 0: Understand the brief and the project

- Read the user's brief. Note brand, industry, audience, tone, the "subjects" (the things inside the film that become interactive: vehicles, products, rooms, garments...), required sections, CTAs, and any facts supplied.
- Inspect the project. **Existing project:** keep its framework, router, styling system, language (JavaScript vs TypeScript) and everything already working; integrate the engine per `references/framework-integration.md`. **Empty folder or no framework stated:** scaffold the template (Vite + vanilla JS + GSAP).
- If the film is missing, say so and continue with the demo film (`--demo`); the film is the backbone, so ask for it. Do not stall on anything else that has a sensible default.

### Phase 1: Study the assets

```bash
node <skill>/scripts/inspect-assets.mjs <assets-dir> --out ASSETS.md
node <skill>/scripts/extract-frames.mjs <film.mp4> --every 1 --out .frames
```

- Open the contact sheets in `.frames/sheets/` (they are images: look at them) to understand the whole film: camera moves, cuts, where the light is, which seconds are calm (good behind copy) and which show subjects (good for hotspots).
- Write a short film log (time ranges → what is on screen → subjects present → usable for copy or for a stage). This drives the storyboard.
- Look at the logo, photography and any brand documents. Extract the brand's real palette tendencies, typographic character and tone of voice. Note which facts are verified (supplied or from an official source) and which are unknown.

### Phase 2: Art direction

Read `references/design-direction.md`, then decide and write down (in the project README or a `DESIGN.md`):
- palette (monochrome ramp by default; one restrained accent only if the brand owns one),
- type pairing (display + text + mono for data) with a reason tied to the brand,
- glass strengths and where each is used,
- motion language (one ease family, durations, what moves and what never moves),
- the cursor states.

Put every decision in `src/styles/tokens.css` (or the project's token system). Components never hard-code colours or fonts.

### Phase 3: Prepare the film

```bash
node scripts/prepare-video.mjs <assets>/film.mp4 --out public/media --name film --stills "4,12,20"
```

- Produces `film-1920.mp4` (desktop) and `film-960.mp4` (touch and narrow screens), `poster.webp`, stills, and `film.manifest.json` (duration, aspect, sources). Paste the printed `sources` into `src/content/site.js`.
- Target under ~15 MB for the desktop encode (raise `--crf`, lower `--large`, or `--trim`). Never ship the raw camera file. Keep the original untouched.
- Never add a second `<video>` element, a second controller, or `autoplay`/`loop`. Time belongs to the scroll.

### Phase 4: Storyboard the scroll

Read `references/film-and-storyboard.md`. Map the film log onto sections:
- **Content beats** (copy, cards, stats, tabs) hold on calm frames *without* subjects, with stronger `data-dim`.
- **Stage beats** (`<section class="stage">`) give the frame to a subject: one small glass caption in a corner, nothing over the subject, `data-dim` near 0. Every hotspot window must fall inside a stage beat (or a section that leaves that part of the frame clear).
- Slices are increasing and stay within the duration; the last slice should reach the film's ending.
- Section heights set pacing: longer section = slower film. A stage for an 8 s pass is ~200-260vh.

### Phase 5: Build

1. Scaffold (greenfield): `node <skill>/scripts/scaffold.mjs <project-dir> --name "Brand" [--demo]`, then `npm install`.
2. Replace the demo content everywhere (it is marked: `data-template-demo` on `<html>`, "demo" wording, `src/content/*`). `check-site.mjs` fails until it is gone.
   - `index.html`: semantic, SEO-relevant copy for every section, logo (inline SVG preferred), nav, metadata, JSON-LD.
   - `src/content/subjects.js`: one record per subject; feeds cards, discovery tabs, tooltips and panels.
   - `src/content/hotspots.js`: keyframes measured on the real film (phase 6).
   - `src/content/site.js`: film sources, chapters, gallery, news, contact, social (null hides a line).
3. Adapt sections to the brief: rename, reorder, remove or add sections, but keep the patterns (attribute-driven reveals, `data-video`, `data-dim`, one modal, one cursor). Add brand-specific sections as needed (configurator teaser, booking, store locator...) only when the brief and verified content support them.
4. Restyle through tokens first, then component CSS. Follow `references/design-direction.md` strictly.

### Phase 6: Hotspots

Read `references/hotspots.md`. In short:
- From the gridded frames, note the first and last second each subject is clearly visible, then read its box `[t, left%, top%, right%, bottom%]` every 0.5 s (more often where it turns or accelerates; 2 keyframes suffice for linear motion).
- Or open the site with `?debug`, scrub to a moment, and **Shift + drag** over the subject: the exact keyframe for the frame on screen is printed to the console and copied.
- Verify at desktop, tablet, phone (portrait crops the 16:9 film; the crop pans toward the active subject automatically).
- Tooltip text = subject name + one-line description. Panel = name, description, images, **verified** specs only, CTAs.

### Phase 7: Motion pass

Read `references/motion-system.md`. Use the declarative attributes (`data-split`, `data-reveal`, `data-depth`, `data-count`, `data-batch`, `data-tilt`, `data-magnetic`, `data-scale-in`, `data-exit`, `data-rule`, `data-cursor`) rather than one-off scripts. Purposeful, smooth, never excessive: one or two motions per element, nothing that fights the film.

### Phase 8: Verify (do not skip)

```bash
npm run check     # static QA, must end with 0 errors
npm run build     # must succeed with no warnings you have not explained
```

Then run the site and test it in a real browser per `references/qa-checklist.md`: scrubbing both directions and freezing, every hotspot at its times (hover, click, keyboard, touch), panel open/close keeps scroll and frame, every link and button, nav and menu, all breakpoints, reduced motion, keyboard-only, console clean. Fix and re-test until clean. Report honestly what was tested and anything not verified.

## Non-negotiables

- **Exactly one `<video>` and one `VideoController`.** ScrollTrigger sets the target; hotspots and UI follow `controller.subscribe`. Nothing else writes `currentTime`.
- **Frame-accurate scrubbing:** short-GOP encode, blob loading, seek-after-seeked loop (already in the template). Never `play()` the film on scroll.
- **Panels freeze the frame and lock scroll without moving it** (`controller.freeze()` on open, `unfreeze()` on close, `html.is-locked` + `scrollbar-gutter: stable`).
- **Hotspots are real `<button>`s**, focusable only while visible, with accessible names; tap-to-reveal then tap-to-open on touch; every subject is also reachable from normal page content (cards, discovery tabs, footer).
- **Never put opaque UI over a subject while its hotspot is active.** Hotspots sit under content (z-index 2 vs 3) so UI stays clickable; stage beats keep the subject clear.
- **Verified content only.** No invented specifications, prices, dates, awards, quotes, people or statistics. Unknown values stay `null` and are not rendered; the panel says specs are available on request. Each spec carries a `source`. Use the brand's real name and assets only when the user is that brand or is building for it; otherwise invent an original brand.
- **No placeholder anything** in the delivered site: no lorem ipsum, "Coming soon" sections, `href="#"`, buttons that do nothing, or demo wording.
- **Reduced motion:** each section shows one representative frame, entrances are instant, counters jump to their value. Content remains complete.
- **Respect the existing project:** do not migrate frameworks or rewrite working features; JavaScript unless the project is TypeScript.

## Anti-patterns (what makes it look generated)

Avoid: purple/blue neon gradients, glows on everything, glass on every element, centred-everything layouts, identical card grids for every section, emoji or stock icons as decoration, generic headlines ("Experience the future of..."), Inter/Roboto/Poppins by default, bouncy easing, parallax on text blocks, spinning 3D objects for no reason, autoplaying sound, scroll hijacking that changes scroll speed, fake testimonials or metrics, and more than one accent colour. The design should feel edited: fewer, larger, better-placed things.

## Definition of done

- `npm run check` reports 0 errors; `npm run build` succeeds.
- Browser-tested on desktop, tablet and phone widths, with and without reduced motion, by mouse, keyboard and touch emulation, console clean.
- Every section has real content, every hotspot opens the right panel at the right moment, every link goes somewhere real.
- The README states how to replace the film, edit hotspots (`?debug`), and which content is pending verification.
