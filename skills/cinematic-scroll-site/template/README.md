# Cinematic scroll site

One continuous film, fixed behind the page and scrubbed by scroll, with interactive subjects inside it. Vite + vanilla JavaScript + GSAP (ScrollTrigger, ScrollToPlugin, SplitText). No framework, no Three.js.

```bash
npm install
npm run dev        # http://localhost:5173  (?debug shows hotspot boxes and film time)
npm run build      # static output in dist/
npm run check      # static QA: must report 0 errors before launch
```

## How the film works

- `index.html` has exactly one `<video>` (`.film__video`). `src/core/VideoController.js` owns it: it downloads the file once into memory with real progress, then moves the frame toward a target time, writing a new `currentTime` only after the previous seek lands.
- `src/core/videoScroll.js` maps scroll to film time with one GSAP ScrollTrigger (`scrub: 0.6`). Every section in `.experience` declares its slice: `data-video="t0,t1"` (seconds).
- Hotspots, the chapter rail and anything else that must match the picture subscribe to the controller (`controller.subscribe`), not to scroll.
- Panels freeze the frame (`controller.freeze()`) and lock scroll without moving it.
- Touch and narrow screens get the 960 px encode. Reduced motion shows one frame per section. If the film cannot load, the poster stays and the page still works.

## Replacing the film

```bash
npm run video -- path/to/film.mp4 --stills "4,12,20"
```

Writes `public/media/film-1920.mp4`, `film-960.mp4`, `poster.webp`, stills and `film.manifest.json`, and prints the `sources` to paste into `src/content/site.js`. Then update the `data-video` slices in `index.html`, the `chapters` in `site.js` and the hotspots.

## Editing hotspots

`src/content/hotspots.js`: keyframes are `[time s, left %, top %, right %, bottom %]` of the video frame.

1. `npm run frames -- path/to/film.mp4 --every 0.5` and read boxes off the gridded frames in `.frames/`, or
2. open `/?debug`, scroll to the moment, **Shift + drag** over the subject: the keyframe is printed to the console and copied.

## Content

| What | Where |
|---|---|
| Section copy, metadata, nav, logo | `index.html` |
| Subjects (cards, tabs, tooltips, panels) | `src/content/subjects.js` |
| Hotspots | `src/content/hotspots.js` |
| Film sources, chapters, gallery, news, contact, social | `src/content/site.js` |
| Colours, type, spacing | `src/styles/tokens.css` |

Only verified facts are published. Specs carry a `source`; unknown values stay `null` and are not shown.
