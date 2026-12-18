# Cinematic Scroll Site: a Claude Code skill

Build premium, **3D cinematic, scroll-driven websites** with Claude Code: one continuous film fixed behind the page and scrubbed frame by frame as you scroll, subjects inside the video you can hover, tap and open, glassmorphism panels, a custom cursor, layered CSS depth and GSAP choreography. For any brand or industry: cars, watches, fashion, architecture, real estate, hotels, hardware, sport.

> Scroll down: the film plays. Scroll up: it rewinds. Stop: it holds the exact frame.
> A car (or a chair, a watch, a room) crosses the frame: a frame locks onto it. Click it: its story opens without the page moving.

The skill gives Claude a proven engine, a working starter, video tooling, a design system, and a strict QA process, so the result feels like a digital showroom rather than a template.

## What you get

| | |
|---|---|
| **Scroll-scrubbed film** | One `<video>`, one `VideoController` as the single source of truth. GSAP ScrollTrigger maps each section to a slice of film time (`data-video="6,14"`). Blob loading + seek-after-seeked loop for smooth scrubbing both ways. |
| **In-video hotspots** | Percentage keyframes over the video frame, interpolated so boxes follow moving subjects; visible only while the subject is on screen; hover glow, tooltip, custom cursor; click/tap opens a panel; keyboard and touch support. A `?debug` mode lets you **Shift + drag** over the film to author keyframes. |
| **Glass panels** | Accessible dialog (focus trap, Escape, return focus). Opening freezes the frame and never moves the scroll. |
| **Art direction** | Monochrome luxury design tokens, type pairings by brand character, one glass recipe, an anti-"AI-look" checklist. |
| **Motion system** | Attribute API: `data-split`, `data-reveal`, `data-depth`, `data-count`, `data-tilt`, `data-magnetic`, `data-batch`, pinned horizontal gallery, hero intro, loader with real progress. No Three.js. |
| **Video tooling** | `prepare-video` (scrub-ready encodes in two sizes + poster + stills), `extract-frames` (gridded, time-stamped frames and contact sheets for studying footage and measuring hotspots), `inspect-assets`, `make-demo-film`. |
| **QA** | `check-site` fails on demo leftovers, film slices outside the film, hotspots that point at nothing or are never visible, dead links, missing alt text, SEO gaps. Plus a full browser test checklist. |
| **Frameworks** | Starter is Vite + vanilla JS. Integration guides for React/Next.js, Vue/Nuxt, Svelte, Astro, and existing Lenis/ScrollSmoother setups. |

## Install

> Full step-by-step guide (prerequisites, four install options, first build, troubleshooting): **[INSTALL.md](INSTALL.md)**

### Option A: as a plugin (recommended)

In Claude Code:

```
/plugin marketplace add Jtcontrolla/3D-Cinematic-Scroll-Skill
/plugin install cinematic-scroll-site@cinematic-scroll
```

### Option B: copy the skill folder

```bash
git clone https://github.com/Jtcontrolla/3D-Cinematic-Scroll-Skill.git
# personal (all projects)
cp -r 3D-Cinematic-Scroll-Skill/skills/cinematic-scroll-site ~/.claude/skills/
# or project only
cp -r 3D-Cinematic-Scroll-Skill/skills/cinematic-scroll-site .claude/skills/
```

Windows (PowerShell):

```powershell
Copy-Item -Recurse 3D-Cinematic-Scroll-Skill\skills\cinematic-scroll-site "$env:USERPROFILE\.claude\skills\"
```

### Requirements

- Node.js 18+ and npm
- [FFmpeg](https://ffmpeg.org/download.html) on PATH for the video scripts (`winget install Gyan.FFmpeg`, `brew install ffmpeg`, `apt install ffmpeg`), or set `FFMPEG_PATH` / `FFPROBE_PATH`

## Use

Put your film, logo and photos in a folder, then ask Claude, for example:

```
Build a premium cinematic scroll website for Atelier Nord, a Copenhagen furniture studio.
The film is assets/showroom.mp4, the logo assets/logo.svg, photos in assets/photos.
Make each piece of furniture in the film clickable. Monochrome, editorial, calm.
```

Or fill in [`skills/cinematic-scroll-site/references/brief-template.md`](skills/cinematic-scroll-site/references/brief-template.md) and paste it.

Claude will: inventory and study the assets (contact sheets of the film), set the art direction, encode the film for scrubbing, storyboard the scroll into content and stage beats, scaffold or integrate the engine, measure hotspots on the real footage, write verified content, run the motion pass, then test with `check-site`, a production build and a real browser.

### Try the starter on its own

```bash
node skills/cinematic-scroll-site/scripts/scaffold.mjs my-site --name "My Brand" --demo
cd my-site
npm install
npm run dev
```

`--demo` renders a 36-second placeholder film (about 3 minutes with FFmpeg) whose three subjects match the template's hotspots, so everything works before your footage exists. Open `http://localhost:5173/?debug` to see the hotspot boxes and the live film time.

Project commands after scaffolding:

| Command | |
|---|---|
| `npm run dev` / `build` / `preview` | Vite |
| `npm run video -- assets/film.mp4` | scrub-ready encodes into `public/media` |
| `npm run frames -- assets/film.mp4 --every 0.5` | gridded frames + contact sheets in `.frames/` |
| `npm run check` | static QA (must report 0 errors before launch) |
| `npm run demo-film` | regenerate the placeholder film |

## Repository layout

```
.claude-plugin/
  plugin.json             plugin manifest
  marketplace.json        lets people install via /plugin marketplace add
skills/cinematic-scroll-site/
  SKILL.md                the workflow Claude follows
  references/             design, film, hotspots, motion, content/SEO, a11y/perf,
                          frameworks, QA, troubleshooting, brief template
  scripts/                scaffold, inspect-assets, extract-frames, prepare-video,
                          make-demo-film, check-site (Node, no dependencies)
  template/               working Vite + GSAP starter
```

## Principles the skill enforces

- Exactly one video and one controller; nothing else writes `currentTime`.
- A subject on screen gets a clear stage: no UI over it while its hotspot is live.
- Verified content only: no invented specs, prices, dates, quotes or statistics. Unknown values are hidden, not guessed.
- No placeholder sections, dead links or buttons that do nothing.
- Keyboard, screen reader, touch and reduced-motion support are part of done, not extras.

## Credits

Built on [GSAP](https://gsap.com) (ScrollTrigger, ScrollToPlugin, SplitText; free for all use since 3.13) and [Vite](https://vite.dev). Video processing by [FFmpeg](https://ffmpeg.org).

## License

[MIT](LICENSE)
