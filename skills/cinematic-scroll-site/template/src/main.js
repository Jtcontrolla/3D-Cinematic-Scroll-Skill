import './styles/main.css';
import { gsap, ScrollTrigger } from './core/gsap.js';
import { VideoController } from './core/VideoController.js';
import { initVideoScroll, createCoverLayout } from './core/videoScroll.js';
import { initHotspots } from './core/hotspots.js';
import { initCursor } from './ui/cursor.js';
import { GlassModal } from './ui/modal.js';
import { createSubjectPanel, createMediaPanel } from './ui/panels.js';
import { initNavigation, scrollToSection, scrollToY } from './ui/navigation.js';
import { createLoader } from './ui/loader.js';
import { initRail } from './ui/rail.js';
import { initReveals } from './animations/reveals.js';
import { heroIntro } from './animations/hero.js';
import { initDepth } from './animations/depth.js';
import { renderShowcase, renderDiscover, renderGallery, renderNews, renderFooter, refreshOnLoad } from './sections/sections.js';
import { subjects, subjectById } from './content/subjects.js';
import { hotspots } from './content/hotspots.js';
import { film, chapters, gallery, news, contact, social } from './content/site.js';

const $ = (s) => document.querySelector(s);

// The film is tied to scroll position: always start at the opening frame.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const video = $('.film__video');
const controller = new VideoController(video, { sources: film.sources });
let scroll = null; // set once the film is ready

/* ------------------------------------------------------------ panels */
// Opening a panel freezes the frame; closing it releases it. Scroll never moves.
const modal = new GlassModal({
  onOpen: () => controller.freeze(),
  onClose: () => controller.unfreeze(),
});

async function flyTo(subject) {
  if (!scroll || !Number.isFinite(subject.time)) return;
  if (modal.isOpen) await modal.close({ returnFocus: false });
  scrollToY(scroll.scrollForTime(subject.time));
}

function openSubject(id, opener) {
  const s = subjectById[id];
  if (!s) return;
  modal.open(createSubjectPanel(s, { onFly: flyTo }), { variant: 'side', opener });
}

function openMedia(item, opener) {
  modal.open(createMediaPanel(item), { variant: 'center', opener });
}

// In-panel links to page sections close the panel first.
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-close-panel]');
  if (a && modal.isOpen) {
    e.preventDefault();
    const id = a.getAttribute('href').slice(1);
    modal.close({ returnFocus: false }).then(() => scrollToSection(id));
  }
}, true);

/* ------------------------------------------------------------ static UI (works before the film loads) */
const cursor = initCursor();
const nav = initNavigation({ nav: $('.nav'), menu: $('#menu') });
renderShowcase({ list: $('.showcase__list'), subjects, onOpen: openSubject });
renderDiscover({ root: $('#discover'), subjects, onOpen: openSubject, onFly: flyTo });
renderNews({ list: $('.news__list'), items: news });
renderFooter({ root: $('.footer'), contact, social, subjects, onOpen: openSubject });
gsap.set(['.nav', '.rail', '.hero__scroll'], { autoAlpha: 0 });

/* ------------------------------------------------------------ boot */
async function boot() {
  const loader = createLoader($('.loader'));
  const minimum = new Promise((r) => setTimeout(r, 1200));

  try {
    await controller.load((p) => loader.progress(p));
  } catch (err) {
    // Film unavailable: the poster stays as a still background; everything else works.
    console.warn('[film] could not be loaded, showing the poster instead.', err);
    document.documentElement.classList.add('no-film');
  }
  await minimum;

  // Pinned sections first, so the film trigger measures their spacing.
  renderGallery({ root: $('#gallery'), items: gallery, onOpen: openMedia });

  const stage = $('.hotspots__stage');
  const aspect = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;
  const layout = createCoverLayout({ video, stage, aspect });
  scroll = initVideoScroll({ controller, root: $('.experience') });
  initHotspots({ stage, layer: $('.hotspots'), controller, layout, hotspots, subjects, onOpen: openSubject });
  if (controller.ready) initRail({ el: $('.rail'), controller, chapters, scrollForTime: scroll.scrollForTime });
  else $('.rail').remove();

  initReveals({ root: document.body, dimmer: $('.film__dim') });
  initDepth(document);

  // The rail belongs to the film; it steps aside over the footer.
  ScrollTrigger.create({
    trigger: '.footer',
    start: 'top 85%',
    onToggle: (self) => gsap.to('.rail', { autoAlpha: self.isActive ? 0 : 1, duration: 0.4, overwrite: true }),
  });

  refreshOnLoad();
  ScrollTrigger.refresh();

  // Debug handle for QA in the console.
  window.__cinematic = { controller, scroll, layout, cursor, nav, gsap, ScrollTrigger };

  await loader.exit();
  heroIntro($('.hero'), video);

  if (location.hash.length > 1) setTimeout(() => scrollToSection(location.hash.slice(1)), 500);
}

boot();
