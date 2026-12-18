# Hotspots: interactive subjects inside the film

## 1. Model

```js
// src/content/hotspots.js
{ id: 'car-a-pass', subject: 'car-a', keyframes: [
  [6.0, 10, 40, 32, 68],   // [time s, left %, top %, right %, bottom %]
  [8.0, 30, 38, 56, 70],
  [10.0, 52, 36, 80, 72],
]}
```

- Coordinates are **percentages of the video frame** (not the screen). The hotspot stage is sized and positioned with the same object-fit: cover math as the video (`createCoverLayout`), so boxes land on the same pixels at every size and crop.
- Visible only between the first and last keyframe; position and size interpolate linearly between keyframes.
- Driven by `controller.subscribe` (the frame on screen), never by scroll, so boxes stay glued to the picture even while the seek catches up.
- `subject` links to `src/content/subjects.js`, which provides tooltip name/caption and the panel. Optional per-hotspot `label`, `caption`, `cursorLabel`.
- Several hotspots may point at the same subject (it appears twice in the film).

## 2. Identify the subjects

From the film log (see film-and-storyboard.md), list each distinct subject the brief cares about: each vehicle, product, room, garment, building. Name it exactly as the brand does. If a subject cannot be identified with certainty (e.g. which trim level a car is), describe it generically ("Grand tourer, coupé") rather than guess a model name.

## 3. Measure keyframes

**Method A: gridded frames** (good for the first pass)

```bash
node scripts/extract-frames.mjs assets/film.mp4 --every 0.5 --from 6 --to 14
```

Each frame has a labelled 10 % grid and its timestamp. For each frame where the subject is visible, read left/top/right/bottom to the nearest 1-2 %. Box the **whole subject** with a little margin (2-3 %), not just its centre.

- Linear motion: first and last frame are enough (plus one in the middle to confirm).
- Turning, accelerating or scaling (approaching the camera): every 0.25-0.5 s around the change.
- Partly off-frame: clamp to 0/100; end the hotspot when less than about a third of the subject remains.
- Start slightly after it fully enters and end slightly before it starts leaving: a box on a half-visible subject looks wrong.

**Method B: in-browser authoring** (best for fine-tuning)

1. Run the site, open `http://localhost:5173/?debug` (add `&fine` in emulated browsers).
2. Active boxes get a red dashed outline and the film time shows bottom-left.
3. Scroll to the moment, hold **Shift** and drag a box over the subject. The keyframe for the frame on screen is printed to the console (`[hotspot keyframe] [12.4, 30.5, 41, 58, 69],`) and copied to the clipboard.
4. Paste into `keyframes` in time order. Repeat at each change of motion.

**Method C: computed** (synthetic or motion-controlled footage): when the path is known (as in the demo film), compute the keyframes from the path.

Check every hotspot at 1440×900, 1024×768, 768×1024 and 375×812. On portrait screens the film is cropped; the layout pans toward the active subject (`layout.setFocus`) so it stays visible.

## 4. Behaviour (already implemented)

| Input | Behaviour |
|---|---|
| Pointer approaching | corner brackets brighten with proximity (`--near`) |
| Hover | brackets expand, glow appears, tooltip slides in (name, one line, "Click for details"), cursor becomes the filled "Discover" ring |
| Click / Enter / Space | opens the subject panel; film freezes; scroll position unchanged |
| Touch, first tap | reveals the tooltip ("Tap again for details") |
| Touch, second tap | opens the panel |
| Swipe starting on a hotspot | still scrolls the page (`touch-action: pan-y`) |
| Tap elsewhere | hides a revealed tooltip |
| Keyboard | active hotspots are in the tab order (`tabIndex 0`), inactive ones are removed (`tabIndex -1`, `aria-hidden`) |
| Near an edge | tooltip flips left (`tag-left`) or below (`tag-below`) |

Hotspots sit at z-index 2, under content (3). This is deliberate: UI stays clickable. Therefore the frame must be clear where a subject is (stage beats).

## 5. The panel

`createSubjectPanel` renders from the subject record:

- media frame with thumbnails (crossfade), kicker, name, tagline, description,
- specs: only entries with a value; units in small mono; a `specsNote` under them (e.g. "Manufacturer figures, 2025 model year"); if none are verified, a single note ("Specifications are published once confirmed…"),
- CTAs: only real destinations (`#contact`, a configurator URL, a brochure PDF that exists); in-page links close the panel first, external links open in a new tab,
- "See it in the film": closes the panel and scrolls to the subject's `time`.

It opens from the side on desktop (slight 3D swing), from the bottom on phones; focus is trapped and returned to the opener; Escape and the backdrop close it.

## 6. Content rules for subjects

- Specs: only from the brief, the brand's official site, press kit or homologation data. Each spec gets a `source`. When sources disagree, use the brand's own figure and say which (specsNote).
- Prices: only when the brand publishes them; include currency, market and date ("From €… in Germany, 2025"). Otherwise omit; never "starting at" guesses.
- No superlatives you cannot source ("fastest", "first", "most powerful").
- Alt text describes the image, not the marketing ("Grey coupé from the front three-quarter in a tunnel").

## 7. Troubleshooting hotspots

- **Box drifts from the subject:** add a keyframe where it starts to drift; motion is not linear there.
- **Box right on desktop, wrong on phone:** something changed the stage geometry. Do not style `.hotspots__stage` size; keep `createCoverLayout` in charge; make sure the video uses `object-fit: cover` and the same `aspect` (from `videoWidth/videoHeight`).
- **Never appears:** its time range is outside every section slice (`check-site` flags this) or the slice passes it too fast to notice; give that stage more height.
- **Cannot click it:** a content element covers it. Move the content, or add `pointer-events: none` to decorative layers.
