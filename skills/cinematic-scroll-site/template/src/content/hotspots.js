/**
 * HOTSPOTS: interactive boxes over subjects inside the film.
 *
 * Keyframe format:  [time (s), left %, top %, right %, bottom %]
 *   Percentages are of the full video frame (not the screen). The hotspot
 *   stage shares the film's object-fit: cover geometry, so they land on the
 *   same pixels at any screen size or crop.
 *
 * A hotspot is visible only between its first and last keyframe, and its box
 * is interpolated linearly between keyframes. Add a keyframe wherever the
 * subject changes direction or speed; 0.5 s apart is usually enough.
 *
 * How to author (see references/hotspots.md):
 *   1. node scripts/extract-frames.mjs <video> --every 0.5   (gridded frames)
 *   2. read each subject's box off the 10 % grid, or
 *   3. open the site with ?debug, scrub to the moment, Shift + drag over the
 *      subject: the keyframe for that frame is printed to the console.
 *
 * Fields: id, subject (id in subjects.js), keyframes, optional label/caption
 * (default to the subject's name/tagline) and cursorLabel.
 *
 * DEMO: these match the boxes drawn by scripts/make-demo-film.mjs exactly.
 */
export const hotspots = [
  {
    id: 'aster-pass',
    subject: 'aster',
    keyframes: [
      [6.1, 12.6, 42, 38.6, 66],
      [13.9, 57.4, 42, 83.4, 66],
    ],
  },
  {
    id: 'vela-approach',
    subject: 'vela',
    keyframes: [
      [16.1, 61.6, 29.9, 77.8, 52.3],
      [23.9, 32.4, 25.1, 60.2, 66.8],
    ],
  },
  {
    id: 'orin-pass',
    subject: 'orin',
    keyframes: [
      [26.1, 69.4, 55, 87.4, 75],
      [33.9, 20.6, 55, 38.6, 75],
    ],
  },
];
