/**
 * SITE: film, chapters, gallery, news, contact.
 * Values that are null are simply not shown: never fill them with guesses.
 *
 * DEMO CONTENT: replace everything here with the real brand's material.
 */
export const film = {
  // Produced by scripts/prepare-video.mjs (or make-demo-film.mjs for the demo).
  sources: {
    large: '/media/film-1920.mp4',
    small: '/media/film-960.mp4',
  },
  poster: '/media/poster.webp',
};

/** Chapter stops on the progress rail: film time (s) and a short name. */
export const chapters = [
  { t: 0, name: 'Arrival' },
  { t: 6, name: 'Aster' },
  { t: 16, name: 'Vela' },
  { t: 26, name: 'Orin' },
  { t: 34.2, name: 'Horizon' },
];

const still = (n, alt) => ({
  src: `/media/demo/still-${n}-1280.webp`,
  srcset: `/media/demo/still-${n}-640.webp 640w, /media/demo/still-${n}-1280.webp 1280w`,
  sizes: '(max-width: 820px) 80vw, 46vw',
  alt,
  width: 1280,
  height: 720,
});

export const gallery = [
  { title: 'First light', caption: 'The opening seconds of the film.', image: still('01', 'A dark gradient before any subject enters') },
  { title: 'Aster in passage', caption: 'Mid-frame, eight seconds in.', image: still('02', 'Aster crossing the frame') },
  { title: 'Vela, close', caption: 'At its largest, near the lens.', image: still('03', 'Vela filling the centre of the frame') },
  { title: 'Orin, low', caption: 'Against the grain of the first pass.', image: still('04', 'Orin low in the frame') },
  { title: 'Horizon', caption: 'The closing frame.', image: still('05', 'The closing frame of the demo film') },
];

/**
 * News: only real items with a real link (or href: null for no link).
 * date is ISO (YYYY-MM-DD) so it can go in a <time> element.
 */
export const news = [
  { date: '2026-01-15', tag: 'Template', title: 'One film, many sections', summary: 'How the page maps each section to a slice of the video, and why nothing else touches the frame.', href: null },
  { date: '2026-01-08', tag: 'Template', title: 'Hotspots that follow the picture', summary: 'Keyframed boxes, interpolated against the frame on screen rather than the scroll position.', href: null },
  { date: '2026-01-02', tag: 'Template', title: 'Glass without the clutter', summary: 'A single glass recipe in three strengths, and where each one belongs.', href: null },
];

/** Contact and social: null hides the line. */
export const contact = {
  email: null,
  phone: null,
  address: null,
};

export const social = [
  // { label: 'Instagram', href: 'https://instagram.com/brand' },
];
