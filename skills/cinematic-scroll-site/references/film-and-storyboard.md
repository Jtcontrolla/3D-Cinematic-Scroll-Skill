# Film and storyboard

## 1. What makes a film good for scrubbing

Best: one continuous camera move (fly-through, orbit, dolly, drone pass), 20-90 s, steady speed, few hard cuts, subjects that enter and leave the frame clearly, calm stretches without subjects (for copy). 16:9 or wider, 1920 px or more.

Usable with care: cut-heavy edits (each cut is a beat boundary; place a section edge on each cut), very fast moves (give them more scroll distance), portrait footage (center content, no wide-frame assumptions).

Unsuitable: footage with burned-in text or logos you cannot show, heavy motion blur everywhere (hotspots unreadable), anything under ~8 s (the page would feel like a loop). Ask for a better clip, or use stills for some sections.

If several clips are supplied, either pick one master film or concatenate them into one (cut points = section edges):

```bash
ffmpeg -i a.mp4 -i b.mp4 -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v]" -map "[v]" -an master.mp4
```

## 2. Study it

```bash
node scripts/extract-frames.mjs assets/film.mp4 --every 1 --out .frames          # overview
node scripts/extract-frames.mjs assets/film.mp4 --every 0.25 --from 12 --to 18   # a detail
```

Look at `.frames/sheets/*.jpg` (contact sheets, row by row) and single frames. Write a film log:

```
0.0–3.5   dark tunnel, light at the end, no subject          → hero (copy left, dim 0.2)
3.5–6.0   exit into daylight, empty road                     → intro (copy + glass, dim 0.5)
6.0–14.0  car A enters left, passes center, exits right      → STAGE car A (caption bottom-left)
14.0–16.0 road only, slow pan                                 → engineering (cards, dim 0.6)
...
```

Mark for each stretch: subjects present (and where), brightness (needs more dim?), motion speed (needs more scroll?), cut points.

## 3. Encode it

`prepare-video.mjs` does all of this:

| Setting | Why |
|---|---|
| `-g 8 -keyint_min 8 -sc_threshold 0` | a keyframe every 8 frames: any seek decodes at most 7 frames |
| `-bf 0` | no B-frames: frames decode in order, backward seeks are cheap |
| `-an` | no audio track: smaller, no autoplay policy issues |
| `-movflags +faststart` | index at the start: metadata immediately, duration known at once |
| `-pix_fmt yuv420p`, H.264 high | plays everywhere, hardware decoded |
| 1920 + 960 widths | desktop vs touch/narrow screens (`smallQuery` in `VideoController`) |
| ≤ 30 fps | more frames do not scrub smoother, they only weigh more |

Budget: desktop encode under ~15 MB (≤ 25 MB hard ceiling), mobile under ~5 MB. If heavier: `--crf 26-28`, `--large 1600`, `--trim a,b`. Re-run `prepare-video` whenever the source changes; never edit encodes by hand.

The `VideoController` downloads the chosen file once into a blob with real progress (shown by the loader), then every seek is local. If the fetch fails or times out it falls back to streaming; if the video cannot play at all, `.no-film` shows the poster and the page still works.

## 4. Map scroll to film

Every section inside `.experience` declares its slice:

```html
<section data-video="6,14">   <!-- film plays 6 → 14 s across this section -->
<section data-video="14">     <!-- film holds on 14 s -->
```

- A slice runs from the moment the section's top reaches the viewport top until the next `[data-video]` section's top does. Sections without `data-video` extend the slice above them.
- The last section plays as it rises into view, so the film reaches its final frame.
- Section **height** sets pacing: same slice, taller section = slower, more cinematic. Rough guide: 25-35vh of scroll per second of fast footage, 10-20vh per second for slow drifts.
- Slices should increase and cover the film to its end (`check-site` warns otherwise). A deliberate rewind (t0 below the previous t1) is allowed but rarely good.
- Pinned sections (e.g. the horizontal gallery) are measured correctly: the film trigger refreshes after pins (`refreshPriority: -100`) and measures pin spacers.

`data-dim="0.6"` sets the black overlay over the film while the section is on stage. Copy-heavy beats 0.5-0.8; stage beats 0-0.1; hero 0.1-0.3.

## 5. Beats: content vs stage

The single most important choreography rule: **a subject on screen needs a clear stage.**

- **Content beat:** copy, cards, stats, tabs, timelines. Place on calm frames with no subject, or where subjects are irrelevant. Stronger dim.
- **Stage beat:** `<section class="stage stage--bl|br|tl|tr">` with a single small glass caption in the corner opposite the subject's path. The subject crosses, its hotspot is live, nothing covers it. Typical height 200-260vh.

Typical sequence for a 30-60 s film:

| # | Section | Beat | Slice idea |
|---|---|---|---|
| 1 | Hero | content (light) | opening seconds, establishing shot |
| 2 | Introduction | content | calm stretch |
| 3 | Showcase cards | content | calm stretch before the first subject |
| 4 | Stage: subject 1 | stage | full pass of subject 1 |
| 5 | Engineering / technology | content | gap between subjects |
| 6 | Stage: subject 2 | stage | |
| 7 | Performance highlights | content | |
| 8 | Stage: subject 3 | stage | |
| 9 | Discovery (tabs + fly to film) | content | calm |
| 10 | Story / heritage | content | slow drift |
| 11 | Gallery (pinned) | content | slow drift |
| 12 | News | content | near the end |
| 13 | Finale / contact | content | final frames |

Adapt freely: fewer subjects → fewer stages; long calm footage → more content beats. Chapters on the rail (`site.js → chapters`) usually mark each stage plus the opening and closing.

## 6. When the film is not ready yet

Scaffold with `--demo` (or `npm run demo-film`). The demo film's three subjects match the template hotspots exactly, so the engine can be built and tested. Replace it with `prepare-video.mjs` output as soon as the real film arrives, then redo the film log, slices and hotspots.
