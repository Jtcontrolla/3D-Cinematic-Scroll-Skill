/**
 * SUBJECTS: the things a visitor can discover inside the film
 * (vehicles, products, rooms, pieces of a collection...).
 *
 * One record feeds the showcase cards, the discovery section, the hotspot
 * tooltips and the detail panel, so a subject is described in one place.
 *
 * CONTENT RULE: publish only verified facts. Every spec carries a `source`.
 * Unknown values stay null (the panel skips them). Never invent prices,
 * performance figures, dates or quotes. If nothing is verified, leave
 * `specs: []` and the panel says specifications are on request.
 *
 * Field reference
 *   id           unique, used by hotspots.js (`subject`)
 *   name         display name
 *   kicker       small label above the name (category, series, year)
 *   tagline      one line, used in tooltips and cards
 *   description  2-4 sentences for the panel
 *   time         a film time (s) where the subject is clearly visible: "See it in the film"
 *   image        { src, srcset?, sizes?, alt, width, height }
 *   gallery      more images for the panel
 *   specs        [{ label, value, unit?, source }]
 *   specsNote    optional note under the specs (e.g. "Manufacturer figures, 2025")
 *   ctas         [{ label, href }]  only real destinations
 *
 * ------------------------------------------------------------------------
 * DEMO CONTENT. Everything below describes the generated demo film
 * (scripts/make-demo-film.mjs). Replace it all with the real subjects.
 * ------------------------------------------------------------------------
 */
const still = (n, alt) => ({
  src: `/media/demo/still-${n}-1280.webp`,
  srcset: `/media/demo/still-${n}-640.webp 640w, /media/demo/still-${n}-1280.webp 1280w`,
  sizes: '(max-width: 820px) 100vw, 40vw',
  alt,
  width: 1280,
  height: 720,
});

export const subjects = [
  {
    id: 'aster',
    name: 'Aster',
    kicker: 'Demo subject 01',
    tagline: 'A long, low form crossing the frame',
    description:
      'Aster is the first subject in the demo film. It enters from the left at six seconds and travels across the frame. Its hotspot follows it with two keyframes, because the motion is linear.',
    time: 10,
    image: still('02', 'Aster, a pale rectangular form crossing a dark gradient'),
    gallery: [still('01', 'The opening frame of the demo film')],
    specs: [
      { label: 'On screen', value: '6.0 – 14.0', unit: 's', source: 'Demo film geometry' },
      { label: 'Frame coverage', value: '26 × 24', unit: '%', source: 'Demo film geometry' },
      { label: 'Hotspot keyframes', value: '2', source: 'src/content/hotspots.js' },
    ],
    specsNote: 'Figures describe the generated demo film.',
    ctas: [{ label: 'Enquire', href: '#contact' }],
  },
  {
    id: 'vela',
    name: 'Vela',
    kicker: 'Demo subject 02',
    tagline: 'Grows as it approaches the camera',
    description:
      'Vela moves towards the centre and grows, the way a car does when it drives toward the lens. Its box scales between keyframes so the hotspot keeps hugging it.',
    time: 20,
    image: still('03', 'Vela, a growing pale form at the centre of the frame'),
    specs: [
      { label: 'On screen', value: '16.0 – 24.0', unit: 's', source: 'Demo film geometry' },
      { label: 'Growth', value: '1.75', unit: '×', source: 'Demo film geometry' },
    ],
    specsNote: 'Figures describe the generated demo film.',
    ctas: [{ label: 'Enquire', href: '#contact' }],
  },
  {
    id: 'orin',
    name: 'Orin',
    kicker: 'Demo subject 03',
    tagline: 'Crosses right to left, low in the frame',
    description:
      'Orin travels against the direction of the first subject, low in the frame. On a portrait phone the crop pans to follow it, so it never leaves the screen.',
    time: 30,
    image: still('04', 'Orin, a pale form low in the frame moving left'),
    specs: [],
    specsNote: 'No specifications are listed for this subject: the panel shows this note instead of inventing them.',
    ctas: [{ label: 'Enquire', href: '#contact' }],
  },
];

export const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s]));
