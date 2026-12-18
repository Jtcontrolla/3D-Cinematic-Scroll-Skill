import { isTouch, isDebug } from './gsap.js';

/**
 * Interpolated hotspot box at film time t, or null when the subject is not
 * on screen. Keyframes: [time s, left %, top %, right %, bottom %] of the
 * full video frame, sorted by time.
 */
export function boxAt(hotspot, t) {
  const k = hotspot.keyframes;
  if (!k?.length || t < k[0][0] || t > k[k.length - 1][0]) return null;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i];
  const b = k[i + 1] || a;
  const p = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1)));
  const lerp = (j) => a[j] + (b[j] - a[j]) * p;
  const l = lerp(1), tp = lerp(2), r = lerp(3), bt = lerp(4);
  return { x: l, y: tp, w: r - l, h: bt - tp, cx: (l + r) / 2, cy: (tp + bt) / 2 };
}

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Renders hotspots on a stage that shares the film's object-fit geometry.
 * Visibility and position come from the frame on screen (controller time),
 * never from scroll, so boxes stay glued to the subject.
 *
 * - Each hotspot is a real <button>: focusable only while visible.
 * - Mouse: proximity glow, hover tag, custom cursor state, click opens.
 * - Touch: first tap reveals the tag, second tap opens. A swipe that starts
 *   on a hotspot still scrolls the page (touch-action: pan-y).
 * - ?debug: outlines, live film time, and drag on the film to print a
 *   keyframe [t, l, t, r, b] to the console (and clipboard).
 */
export function initHotspots({ stage, layer, controller, layout, hotspots, subjects, onOpen }) {
  const touch = isTouch();
  const byId = Object.fromEntries(subjects.map((s) => [s.id, s]));

  const items = hotspots.map((h) => {
    const s = byId[h.subject];
    if (!s) console.warn(`[hotspots] "${h.id}" points to unknown subject "${h.subject}"`);
    const name = h.label || s?.name || h.id;
    const caption = h.caption || s?.tagline || '';
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hotspot';
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('aria-label', `${name}. ${caption}. Open details`);
    el.dataset.cursor = 'hotspot';
    el.dataset.cursorLabel = h.cursorLabel || 'Discover';
    el.innerHTML = `
      <span class="hotspot__frame" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="hotspot__pulse" aria-hidden="true"></span>
      <span class="hotspot__tag glass" aria-hidden="true">
        <span class="hotspot__name">${esc(name)}</span>
        ${caption ? `<span class="hotspot__caption">${esc(caption)}</span>` : ''}
        <span class="hotspot__cta">${touch ? 'Tap again for details' : 'Click for details'}</span>
      </span>`;
    el.addEventListener('click', () => {
      if (touch && !el.classList.contains('is-hover')) {
        items.forEach((it) => it.el.classList.remove('is-hover'));
        el.classList.add('is-hover');
        return;
      }
      el.classList.remove('is-hover');
      onOpen(h.subject, el);
    });
    stage.appendChild(el);
    return { h, el, active: false };
  });

  const debug = isDebug();
  let readout = null;
  if (debug) {
    document.documentElement.classList.add('is-debug');
    readout = Object.assign(document.createElement('div'), { className: 'debug-time' });
    document.body.appendChild(readout);
  }

  function update(t) {
    let focusX = null;
    for (const it of items) {
      const box = boxAt(it.h, t);
      const active = !!box;
      if (active !== it.active) {
        it.active = active;
        it.el.classList.toggle('is-active', active);
        it.el.tabIndex = active ? 0 : -1;
        it.el.setAttribute('aria-hidden', String(!active));
        if (!active) it.el.classList.remove('is-hover');
      }
      if (box) {
        const st = it.el.style;
        st.left = `${box.x}%`;
        st.top = `${box.y}%`;
        st.width = `${box.w}%`;
        st.height = `${box.h}%`;
        it.el.classList.toggle('tag-left', box.cx > 62);
        it.el.classList.toggle('tag-below', box.cy < 18);
        if (focusX === null) focusX = box.cx / 100;
      }
    }
    // On portrait screens, pan the crop towards the visible subject.
    layout.setFocus(focusX ?? 0.5);
    if (readout) readout.textContent = `t = ${t.toFixed(2)} s`;
  }

  // Proximity glow as the pointer approaches an active hotspot.
  let px = -1e4, py = -1e4, raf = 0;
  const near = () => {
    raf = 0;
    for (const it of items) {
      if (!it.active) continue;
      const r = it.el.getBoundingClientRect();
      const dx = Math.max(r.left - px, 0, px - r.right);
      const dy = Math.max(r.top - py, 0, py - r.bottom);
      it.el.style.setProperty('--near', Math.max(0, 1 - Math.hypot(dx, dy) / 260).toFixed(2));
    }
  };
  const onMove = (e) => {
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(near);
  };
  if (!touch) window.addEventListener('pointermove', onMove, { passive: true });

  const enter = (e) => e.currentTarget.classList.add('is-hover');
  const leave = (e) => e.currentTarget.classList.remove('is-hover');
  items.forEach(({ el }) => {
    if (!touch) {
      el.addEventListener('pointerenter', enter);
      el.addEventListener('pointerleave', leave);
    }
    el.addEventListener('focus', enter);
    el.addEventListener('blur', leave);
  });

  // Tap anywhere else dismisses a revealed tag on touch screens.
  const onDocTap = (e) => {
    if (!e.target.closest('.hotspot')) items.forEach((it) => it.el.classList.remove('is-hover'));
  };
  if (touch) document.addEventListener('pointerdown', onDocTap, { passive: true });

  const unsubscribe = controller.subscribe((t) => update(t));
  update(controller.time);

  const destroyAuthoring = debug ? initKeyframeAuthoring({ stage, layer, controller }) : () => {};

  return {
    update: () => update(controller.time),
    destroy() {
      unsubscribe();
      destroyAuthoring();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDocTap);
      cancelAnimationFrame(raf);
      items.forEach(({ el }) => el.remove());
      readout?.remove();
    },
  };
}

/**
 * ?debug authoring aid: Shift + drag over the film draws a box and prints
 * the keyframe for the current frame, ready to paste into hotspots.js.
 */
function initKeyframeAuthoring({ stage, layer, controller }) {
  const ghost = Object.assign(document.createElement('div'), { className: 'debug-box' });
  stage.appendChild(ghost);
  let start = null;
  const pct = (e) => {
    const r = stage.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  };
  const down = (e) => {
    if (!e.shiftKey) return;
    e.preventDefault();
    start = pct(e);
    layer.classList.add('is-authoring');
  };
  const move = (e) => {
    if (!start) return;
    const [x, y] = pct(e);
    Object.assign(ghost.style, {
      display: 'block',
      left: `${Math.min(x, start[0])}%`, top: `${Math.min(y, start[1])}%`,
      width: `${Math.abs(x - start[0])}%`, height: `${Math.abs(y - start[1])}%`,
    });
  };
  const up = (e) => {
    if (!start) return;
    const [x, y] = pct(e);
    const r = (n) => Math.round(n * 10) / 10;
    const kf = [r(controller.time), r(Math.min(x, start[0])), r(Math.min(y, start[1])), r(Math.max(x, start[0])), r(Math.max(y, start[1]))];
    const line = `[${kf.join(', ')}],`;
    console.info('[hotspot keyframe]', line);
    navigator.clipboard?.writeText(line).catch(() => {});
    start = null;
    layer.classList.remove('is-authoring');
    setTimeout(() => { ghost.style.display = 'none'; }, 1200);
  };
  window.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  return () => {
    window.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    ghost.remove();
  };
}
