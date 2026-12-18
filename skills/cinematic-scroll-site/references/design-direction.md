# Design direction

The default direction is **monochrome luxury engineering**: black, white and greys, refined type, generous space, glass used sparingly, cinematic motion. It suits automotive, watches, audio, architecture, hardware, fashion, hospitality. Adapt it to the brand, but keep the discipline.

## 1. Principles

1. **The film is the hero.** UI frames the footage; it never competes with it. If a section has nothing to say, give the frame back to the film.
2. **Fewer, larger, better-placed.** One idea per screen. Big display type, short copy, lots of black.
3. **Edited, not decorated.** Every line, glow, gradient and animation must earn its place. Remove one thing before adding another.
4. **Engineering precision.** Hairlines, mono figures for data, aligned baselines, consistent radii, tabular numbers.
5. **Contrast is a craft.** Text over video always gets support: `data-dim`, the vignette, or a glass panel. Check the darkest and brightest frame under every line of copy.

## 2. Colour

Monochrome ramp (in `tokens.css`):

| Token | Value | Use |
|---|---|---|
| `--black` | #050505 | page, film letterbox, footer |
| `--ink` | #0b0b0c | deep surfaces |
| `--graphite` | #17171a | image placeholders, raised surfaces |
| `--steel` | #2a2a2e | borders on light, dividers |
| `--grey` | #8a8a90 | secondary icons |
| `--silver` | #c9c9cd | taglines, secondary emphasis |
| `--paper` | #ededeb | primary text, solid buttons |
| `--white` | #ffffff | headlines, active states |

Text levels: `--text` (paper), `--text-mute` (66%), `--text-faint` (42%). Never go below 4.5:1 for body text over the darkest *and* brightest frame behind it.

**Accent:** only if the brand owns one (a racing colour, a heritage hue). Use it in at most three places (e.g. the active rail dot, one CTA, the cursor ring in hotspot state). Never as a gradient. Never add an accent the brand does not have.

**Light themes:** possible for brands whose footage is bright (interiors, fashion on white). Invert the ramp in tokens, swap glass to `rgba(255,255,255,0.5)` with dark text, raise `data-dim` to a white overlay (`.film__dim { background: var(--white) }`). Keep everything else.

## 3. Typography

Three roles, set in tokens: **display** (headlines, names, numbers), **text** (reading), **mono** (labels, specs, timecodes). Self-host or use Google Fonts with `display=swap` and preconnect; load only the weights you use.

Pairings by brand character (choose one, write down why):

| Character | Display | Text | Mono |
|---|---|---|---|
| Engineering, speed (default) | Archivo (wide, `wdth` 112-125, light) | Archivo (`wdth` 100) | JetBrains Mono |
| Swiss precision, hardware | Space Grotesk / Neue Montreal* | Inter Display* or Geist | Geist Mono |
| Heritage luxury, watches, hospitality | Cormorant Garamond / Canela* | Manrope or Instrument Sans | IBM Plex Mono |
| Fashion, editorial | Bodoni Moda / Editorial New* | Inter Tight or Satoshi* | Space Mono |
| Architecture, real estate | Syne / PP Neue Machina* | Instrument Sans | JetBrains Mono |
| Sport, performance | Big Shoulders Display (condensed, uppercase) | Instrument Sans | JetBrains Mono |

\* commercial: only if the brand licenses it.

Rules: display at light weights and tight tracking (-0.03 to -0.045em) for large sizes; uppercase only with condensed faces; body 17px+, line-height 1.5-1.65, measure 55-75 characters; mono labels uppercase with +0.12em tracking; `font-variant-numeric: tabular-nums` on stats; `text-wrap: balance` on headlines.

## 4. Glass

One recipe, three strengths (already in `base.css`):

- `.glass` (38% black, blur 22px): captions, stats, feature cards, tooltips.
- `.glass--strong` (76% black): panels, menu, discovery UI, anything with long text.
- Nav glass appears only after scrolling starts.

Every glass surface: 1px hairline border (`--line`), inner top highlight, soft long shadow, radius from the scale (24/16/10). A fallback for browsers without `backdrop-filter` is built in. Do not stack glass on glass; do not use glass for full-width section backgrounds.

## 5. Layout

- 12-column mental grid, `--pad` gutters (`clamp(1.25rem, 4.5vw, 5rem)`), max width 1440px for content blocks; the film is always full-bleed.
- Section rhythm: generous vertical padding (`--section-y`), asymmetric placements (headline left, supporting glass block right), and periodic stage beats where the frame is almost empty.
- Vary section forms: a split intro, a card row, a feature trio, a giant outline statement, a tabbed discovery panel, a sticky-head timeline, a pinned horizontal gallery, a centred finale. Do not repeat the same layout twice in a row.
- Numbers and labels: section eyebrows in mono (`02 · Engineering`), index numbers on cards.
- Mobile: single column, sticky behaviours off, captions full width, tap targets 44px+.

## 6. Components (look)

- **Buttons:** pill shape; solid (paper on black) for the primary action, glass for secondary, ghost for tertiary. Hover fills from below (`::before` translate), magnetic pull on primary CTAs only.
- **Cards:** image top, mono index, display name, one-line tagline, underlined CTA. 3D tilt and glare on hover (desktop). Whole card clickable, real button inside.
- **Specs:** definition list, label left (muted), value right in mono with unit in small caps.
- **Hotspots:** four corner brackets (not a full rectangle), a breathing centre dot, a glow when hovered, tooltip in glass beside the subject (flips side near edges).
- **Cursor:** frosted ring + exact dot; grows on links, fills with a label (`Discover`, `View`, `Drag`) on cards and hotspots; hidden on touch.
- **Rail:** thin vertical line on the right with chapter dots and a timecode; fills with film progress.
- **Loader:** wordmark, hairline progress bar with real percentage, curtain exit.

## 7. Imagery

- Use the supplied photography; crop to consistent aspect ratios (16:10 cards, 16:9 gallery). Convert to WebP/AVIF at 640 and 1280 px with explicit width/height.
- Stills from the film (`prepare-video.mjs --stills`) are a good source for cards and gallery when photography is thin.
- Keep the footage's natural colour unless the brief asks for a grade. No CSS greyscale on brand photography unless the art direction is explicitly black-and-white.
- Never use stock images that imply things the brand did not show (people, places, products).

## 8. The anti-template checklist

Before calling the design done, confirm none of these are present:

- [ ] neon/purple/blue gradients, gradient text, rainbow borders
- [ ] glow or shadow on every element
- [ ] glass on everything
- [ ] the same card grid repeated across sections
- [ ] centred text in every section
- [ ] emoji, generic icon sets used as decoration
- [ ] headlines like "Experience the future of…", "Unleash…", "Elevate…"
- [ ] default Inter/Roboto/Poppins without a reason
- [ ] bouncy/elastic easing on content (elastic is only for the magnetic spring-back)
- [ ] text that sits over a busy frame without dimming or glass
- [ ] more than one accent colour, or an accent the brand does not own
- [ ] fake testimonials, ratings, logos of "partners", made-up stats
