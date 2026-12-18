# Content and SEO

## 1. Section blueprint

Adapt names and order to the brand; keep every section real.

| Section | Purpose | Typical content | Pattern |
|---|---|---|---|
| Hero | the promise in one line | eyebrow, H1 (2-5 words), one sentence, 2 CTAs, small glass note | chars rise, film fades up |
| Introduction | who the brand is | eyebrow, H2 statement, 2-3 sentences in glass | split + blur reveal |
| Showcase / collection | the subjects | one card per subject | tilt cards, batch rise |
| Stage beats | subjects in the film | corner caption only | hotspots live |
| Engineering / technology | how it is made | 3 features (title + 2 sentences) | glass trio, tilt |
| Performance / highlights | proof in numbers | 3-4 **verified** figures with units | counters, outline statement |
| Discovery | explore subjects interactively | tabs, preview, "Full details", "Find it in the film" | tablist |
| Story / heritage | why it exists | 3-5 milestones (verified dates) | sticky head, timeline |
| Gallery | atmosphere | 5-8 images or film stills | pinned horizontal |
| News / updates | it is alive | 3 real items with links | glass cards |
| Finale / contact | the action | one line, one CTA | scale-in |
| Footer | navigation and facts | links, subjects, contact, social, legal | |

If a section has no real material (no news, no verified history), **remove it** or replace it with something the brand does have. Never ship an empty or "coming soon" section.

## 2. Voice

- Short, concrete, confident. Verbs over adjectives. One idea per sentence.
- Headlines 2-7 words. Eyebrows numbered (`03 · Engineering`).
- Use the brand's own terms (model names, materials, places) exactly as they write them.
- No filler superlatives, no "cutting-edge", "next-level", "unleash", "elevate", "seamless", "revolutionary" unless quoting the brand.

## 3. Verified-facts policy

| Kind | Allowed sources | If unknown |
|---|---|---|
| Specs (power, range, dimensions, materials) | brief, official site, press kit, homologation | omit; panel says "on request" |
| Prices | brand's published price with market and date | omit |
| Dates, milestones, awards | official history, reputable press | omit the milestone |
| People, quotes | supplied by the user | omit |
| Contact, address, hours | supplied by the user / official site | null (hidden) |
| Statistics on the page | verified figures with source | use engineering or experience facts about the site instead, or remove |

Record sources in the data (`source` on specs, comments in `site.js`) and list anything pending verification in the README. When building for a real brand without being that brand's team, keep the content factual and avoid implying endorsement; when the brand is invented, keep everything original.

## 4. SEO and metadata (index.html)

- `<html lang>`, one `<h1>`, a logical heading order (H2 per section, H3 inside).
- `<title>`: `Brand | What it is` (50-60 characters). Meta description 70-160 characters, specific.
- Canonical URL and absolute `og:image`/`og:url` once the domain is known (`check-site` warns until then). `og:image` 1200×630 from a strong film still.
- `theme-color`, `color-scheme`, favicon (SVG + 180px PNG apple-touch-icon if available).
- JSON-LD: `Organization` (or `Brand`, `AutoDealer`, `Product`, `LocalBusiness`, `Hotel`… whichever is true) with name, url, logo, sameAs (official social links only).
- Real text in HTML for every section (not only canvas or video), so the page is indexable and readable without JS (`<noscript>` notice).
- Images: descriptive alt, width/height, lazy below the fold, `fetchpriority="high"` + preload for the poster.
- Internal anchors: every `href="#id"` has a target (`check-site` verifies).

## 5. Footer

Navigation, subjects (buttons opening panels), contact lines (only those set), official social links, legal line with the current year (auto), back-to-top. Add legal pages (privacy, imprint, cookies) only if they exist; never link to `#`.
