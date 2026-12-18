# Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Scrubbing is jerky, especially backwards | long GOP or B-frames in the encode | re-encode with `prepare-video.mjs` (`-g 8 -bf 0`); check "max keyframe gap" ≤ 0.3 s |
| Film lags far behind scroll on a slow phone | heavy encode, big blur over video | use the 960 encode for touch, raise `--crf`, `.is-slow-seek` lowers blur; reduce `scrub` to 0.4 |
| Film does not move at all | no `[data-video]` inside `.experience`, or load failed (`.no-film` on `<html>`) | check console warning, file path in `site.js`, `npm run check` |
| Film stops short of its ending | last slice ends early, or last section too short | extend the last `data-video` to the duration; the engine plays the last slice as it rises into view |
| Film jumps when a pinned section starts | trigger measured before the pin spacing | keep `refreshPriority: -100` on the film trigger; create pins before `initVideoScroll`; call `ScrollTrigger.refresh()` after late content |
| Everything frozen, loader never exits, in an agent browser | hidden pane pauses rAF | see qa-checklist.md "Testing in an automated or hidden browser" |
| Hotspot offset on some screens | stage geometry differs from video | do not resize `.hotspots__stage` in CSS; pass the real aspect (`videoWidth / videoHeight`); `object-fit: cover` on the video |
| Hotspot visible but not clickable | content above it | stage beats keep the area clear; decorative layers `pointer-events: none` |
| Hotspot never appears | keyframe times outside every slice, or too brief | `check-site` flags it; give the stage more height |
| Panel open moves the page | `overflow: hidden` without gutter, or focus scrolling | keep `scrollbar-gutter: stable`, `focus({ preventScroll: true })` |
| Page jumps on mobile when the URL bar hides | resize refresh | `ScrollTrigger.config({ ignoreMobileResize: true })` (default in template); use `svh` units for full-height blocks |
| Text unreadable on bright frames | not enough dim or no glass | raise `data-dim`, put copy in `.glass`, move it to a darker region |
| SplitText lines break wrongly after fonts load | split before fonts loaded | refresh after `document.fonts.ready` (template does); split with `mask: 'lines'` |
| Custom cursor shows on a phone or tablet | pointer detection | `isTouch()` uses `(hover: none), (pointer: coarse)`; do not force with `?fine` in production |
| Vite cannot serve the film / range errors | file outside `public/` | keep encodes in `public/media/` |
| `ffmpeg` not found | not installed or not on PATH | install FFmpeg (winget/brew/apt) or set `FFMPEG_PATH` / `FFPROBE_PATH` |
| Safari: first frame black | `loadeddata` not reached | template awaits `loadeddata`; keep `muted playsinline`; poster covers the gap |
| Huge first load | 4K or unencoded source | `prepare-video.mjs --large 1600 --crf 27`; never ship the camera file |
