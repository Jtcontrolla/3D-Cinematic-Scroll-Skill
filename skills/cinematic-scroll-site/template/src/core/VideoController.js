/**
 * VideoController: the single source of truth for the film.
 *
 * Owns the one <video> element on the page. Scroll sets a *target* time;
 * the controller moves the displayed frame towards it and tells subscribers
 * which frame is actually on screen. Hotspots, the progress rail and anything
 * else that must line up with the picture subscribe here, never to scroll.
 *
 * - The file is fetched once with real progress and played from an in-memory
 *   blob, so every seek is served locally (no network round trips while
 *   scrubbing). If that is slow or fails it falls back to streaming.
 * - Seeks are rate-limited by the browser itself: a new currentTime is only
 *   written once the previous seek has landed (`seeked`), driven by
 *   requestAnimationFrame. Fast scrolling never piles up seeks.
 * - freeze()/unfreeze() hold the frame still while a panel is open.
 */
export class VideoController {
  /**
   * @param {HTMLVideoElement} video
   * @param {{ sources: { large: string, small?: string }, smallQuery?: string, fetchTimeout?: number }} opts
   */
  constructor(video, { sources, smallQuery = '(max-width: 820px), (pointer: coarse)', fetchTimeout = 20000 } = {}) {
    this.video = video;
    this.sources = sources;
    this.smallQuery = smallQuery;
    this.fetchTimeout = fetchTimeout;
    this.duration = 0;
    this.target = 0;
    this.frozen = false;
    this.ready = false;
    this.listeners = new Set();
    this.raf = 0;
    this.seekStart = 0;
    this.seekSamples = [];
    this.objectUrl = null;

    this.tick = this.tick.bind(this);
    this.onSeeked = this.onSeeked.bind(this);
    this.onSeeking = () => { this.seekStart = performance.now(); };

    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.addEventListener('seeking', this.onSeeking);
    video.addEventListener('seeked', this.onSeeked);
  }

  pickSource() {
    const small = this.sources.small && window.matchMedia(this.smallQuery).matches;
    return small ? this.sources.small : this.sources.large;
  }

  /** Resolves once metadata and the first frame are available. onProgress gets 0..1. */
  async load(onProgress = () => {}) {
    const url = this.pickSource();
    let src = url;
    try {
      src = await this.fetchAsBlob(url, onProgress);
    } catch {
      // Streaming fallback: the browser fetches byte ranges as it needs them.
      this.video.preload = 'auto';
      onProgress(1);
    }
    this.video.src = src;
    await this.waitFor('loadedmetadata');
    this.duration = this.video.duration || 0;
    if (this.video.readyState < 2) await this.waitFor('loadeddata');
    this.ready = true;
    this.emit();
    return this;
  }

  async fetchAsBlob(url, onProgress) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.fetchTimeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok || !res.body) throw new Error(`fetch failed: ${res.status}`);
      const total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body.getReader();
      const chunks = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) onProgress(Math.min(1, received / total));
      }
      onProgress(1);
      this.objectUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
      return this.objectUrl;
    } finally {
      clearTimeout(timer);
    }
  }

  waitFor(event) {
    return new Promise((resolve, reject) => {
      const ok = () => { cleanup(); resolve(); };
      const fail = () => { cleanup(); reject(new Error('video error')); };
      const cleanup = () => {
        this.video.removeEventListener(event, ok);
        this.video.removeEventListener('error', fail);
      };
      this.video.addEventListener(event, ok, { once: true });
      this.video.addEventListener('error', fail, { once: true });
    });
  }

  /** The time the film should show. Cheap: call it on every scroll update. */
  setTarget(t) {
    if (!this.duration) { this.target = Math.max(0, t); return; }
    this.target = Math.min(Math.max(0, t), this.duration - 0.04);
    if (!this.raf && !this.frozen) this.raf = requestAnimationFrame(this.tick);
  }

  tick() {
    this.raf = 0;
    if (this.frozen || !this.ready) return;
    const v = this.video;
    if (Math.abs(v.currentTime - this.target) < 0.015) return; // settled
    if (!v.seeking) v.currentTime = this.target;
    this.raf = requestAnimationFrame(this.tick);
  }

  onSeeked() {
    // Average seek cost; a slow device gets a class it can use to lighten effects.
    this.seekSamples.push(performance.now() - this.seekStart);
    if (this.seekSamples.length > 20) this.seekSamples.shift();
    if (this.seekSamples.length === 20) {
      const avg = this.seekSamples.reduce((a, b) => a + b, 0) / 20;
      document.documentElement.classList.toggle('is-slow-seek', avg > 220);
    }
    this.emit();
  }

  /** The time of the frame actually on screen. */
  get time() {
    return this.video.currentTime || 0;
  }

  /** While a panel is open the frame must not move. */
  freeze() {
    this.frozen = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  unfreeze() {
    this.frozen = false;
    this.setTarget(this.target);
  }

  /** fn(time, duration) runs every time a new frame lands. Returns an unsubscribe function. */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    const t = this.time;
    this.listeners.forEach((fn) => fn(t, this.duration));
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.video.removeEventListener('seeking', this.onSeeking);
    this.video.removeEventListener('seeked', this.onSeeked);
    this.listeners.clear();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }
}
