# Framework integration

The engine is framework-agnostic: `VideoController`, `initVideoScroll`, `createCoverLayout`, `initHotspots`, `GlassModal`, `initCursor`, `initReveals`, `initDepth`. Copy `template/src/core`, `ui`, `animations` (and the CSS) into the project, keep the project's router, styling system and language. Convert to TypeScript only if the project is TypeScript (add types; do not change behaviour).

General rules in any framework:

- Render the film, hotspot layer and cursor **once**, in the root layout, outside route transitions. Never re-mount the `<video>` on navigation.
- Initialise in a client-only effect after the DOM exists; destroy everything on unmount (`destroy()` functions, `gsap.context().revert()`, `ScrollTrigger.getAll().forEach(t => t.kill())` for page-level triggers).
- Content sections can be components; they only need the same attributes (`data-video`, `data-dim`, `data-split`…). Call `ScrollTrigger.refresh()` after they render or change height.
- Static assets (`/media/*`) go in the framework's public/static folder.
- GSAP: `npm i gsap`; in React use `@gsap/react` (`useGSAP`) for scoping and cleanup.

## React / Next.js (App Router)

```jsx
// app/components/CinematicFilm.jsx
'use client';
import { useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap, ScrollTrigger } from '@/lib/cinematic/core/gsap';
import { VideoController } from '@/lib/cinematic/core/VideoController';
import { initVideoScroll, createCoverLayout } from '@/lib/cinematic/core/videoScroll';
import { initHotspots } from '@/lib/cinematic/core/hotspots';
import { film } from '@/content/site';
import { subjects } from '@/content/subjects';
import { hotspots } from '@/content/hotspots';

export default function CinematicFilm({ experienceRef, onOpenSubject }) {
  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const controller = new VideoController(videoRef.current, { sources: film.sources });
    let scroll, layout, spots, alive = true;
    controller.load().catch(() => document.documentElement.classList.add('no-film')).then(() => {
      if (!alive) return;
      const v = videoRef.current;
      layout = createCoverLayout({ video: v, stage: stageRef.current, aspect: v.videoWidth / v.videoHeight || 16 / 9 });
      scroll = initVideoScroll({ controller, root: experienceRef.current });
      spots = initHotspots({ stage: stageRef.current, layer: layerRef.current, controller, layout, hotspots, subjects, onOpen: onOpenSubject });
      ScrollTrigger.refresh();
    });
    return () => { alive = false; spots?.destroy(); scroll?.destroy(); layout?.destroy(); controller.destroy(); };
  }, [experienceRef, onOpenSubject]);

  return (
    <>
      <div className="film" aria-hidden="true">
        <div className="film__frame">
          <video ref={videoRef} className="film__video" muted playsInline preload="metadata" poster={film.poster} />
        </div>
        <div className="film__dim" /><div className="film__vignette" />
      </div>
      <div ref={layerRef} className="hotspots" role="group" aria-label="Subjects in the film">
        <div ref={stageRef} className="hotspots__stage" />
      </div>
    </>
  );
}
```

- Put it in `app/layout.jsx` (or the home page if only one page scrubs). Mark the module `'use client'`; never import GSAP in a Server Component.
- `onOpenSubject` should be stable (`useCallback`) and open the modal; let `GlassModal` own the dialog, or reimplement it with the same behaviour (freeze on open, unfreeze on close, focus trap, no scroll movement).
- Reveals: call `initReveals({ root, dimmer })` inside `useGSAP(() => …, { scope: root })` so it reverts automatically.
- Next `<Image>` is fine for cards/gallery; keep the poster as a plain preloaded image for LCP.
- Disable `scroll-behavior: smooth` from global CSS; ScrollTrigger and ScrollToPlugin handle smoothness.

## Vue 3 / Nuxt

Create the controller in `onMounted`, destroy in `onBeforeUnmount`. In Nuxt wrap the film in `<ClientOnly>`. Use template refs for video/stage/layer. Use `gsap.context(() => …, rootEl)` in `onMounted` and `ctx.revert()` on unmount for reveals.

## Svelte / SvelteKit

`onMount(() => { …init…; return () => { …destroy… } })`. Guard with `browser` from `$app/environment`. Bind elements with `bind:this`.

## Astro

Keep sections as `.astro` components (static HTML, great for SEO) and run the engine from one `<script>` in the layout (Astro bundles it as a module). With View Transitions, mark the film `transition:persist` and re-run `initVideoScroll`/`initReveals` on `astro:page-load`, killing old triggers first.

## Existing sites with a scroll library

- Lenis / Locomotive: hook ScrollTrigger to it (`lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`). Do not double-smooth: lower the film `scrub` to 0.2-0.3.
- GSAP ScrollSmoother: works; the `.film` and `.hotspots` layers must stay outside the smooth wrapper (fixed elements cannot live inside a transformed container).
- CSS `scroll-snap` on the root conflicts with scrubbing: remove it on scrubbed pages.
