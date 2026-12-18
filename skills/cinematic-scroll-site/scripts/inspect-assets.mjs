#!/usr/bin/env node
/**
 * inspect-assets: inventory of everything the brand supplied, so the design
 * is built around real material instead of assumptions.
 *
 *   node scripts/inspect-assets.mjs <assets-dir> [--out ASSETS.md]
 *
 * Lists videos (duration, size, fps, keyframe spacing, audio, and whether
 * they are ready for scrubbing), images (dimensions, orientation, weight),
 * logos/vectors, fonts and documents. Writes a Markdown report.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, probe, keyframes, fail, mb } from './_lib.mjs';

const args = parseArgs();
const dir = args._[0];
if (!dir || !fs.existsSync(dir)) fail('Usage: node scripts/inspect-assets.mjs <assets-dir> [--out ASSETS.md]');

const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi)$/i;
const IMAGE = /\.(jpe?g|png|webp|avif|gif|tiff?|heic)$/i;
const VECTOR = /\.(svg|ai|eps|pdf)$/i;
const FONT = /\.(woff2?|ttf|otf)$/i;
const DOC = /\.(md|txt|docx?|pdf|json|csv|xlsx?)$/i;
const SKIP = /(^|[\\/])(node_modules|\.git|dist|\.frames)([\\/]|$)/;

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (SKIP.test(p)) continue;
    if (e.isDirectory()) walk(p);
    else files.push(p);
  }
})(dir);

const rel = (f) => path.relative(dir, f).split(path.sep).join('/');
const videos = [], images = [], vectors = [], fonts = [], docs = [], other = [];

for (const f of files) {
  const size = fs.statSync(f).size;
  try {
    if (VIDEO.test(f)) {
      const p = probe(f);
      const kf = keyframes(f);
      const gap = kf.reduce((m, t, i) => (i ? Math.max(m, t - kf[i - 1]) : m), kf[0] ?? 0);
      videos.push({ f, ...p, maxKeyGap: gap, scrubReady: gap <= 0.4 && !p.hasAudio });
    } else if (IMAGE.test(f)) {
      const p = probe(f);
      images.push({ f, size, width: p.width, height: p.height });
    } else if (VECTOR.test(f) && !/\.pdf$/i.test(f)) vectors.push({ f, size });
    else if (FONT.test(f)) fonts.push({ f, size });
    else if (DOC.test(f)) docs.push({ f, size });
    else other.push({ f, size });
  } catch (err) {
    other.push({ f, size, note: `could not read (${err.message.split('\n')[0]})` });
  }
}

const orient = (w, h) => (!w ? '?' : w / h > 1.2 ? 'landscape' : w / h < 0.85 ? 'portrait' : 'square');
const lines = [`# Asset inventory: ${path.resolve(dir)}`, '', `${files.length} files.`, ''];

lines.push('## Videos', '');
if (!videos.length) lines.push('None. The scroll film needs one: ask for it, or use the demo film while waiting.', '');
else {
  lines.push('| File | Size | Resolution | FPS | Duration | Max keyframe gap | Audio | Scrub-ready |', '|---|---|---|---|---|---|---|---|');
  videos.forEach((v) => lines.push(`| ${rel(v.f)} | ${mb(v.size)} | ${v.width}×${v.height} | ${v.fps.toFixed(2)} | ${v.duration.toFixed(2)} s | ${v.maxKeyGap.toFixed(2)} s | ${v.hasAudio ? 'yes' : 'no'} | ${v.scrubReady ? 'yes' : 'no: run prepare-video.mjs'} |`));
  lines.push('');
}

lines.push('## Images', '');
if (!images.length) lines.push('None.', '');
else {
  lines.push('| File | Size | Dimensions | Orientation |', '|---|---|---|---|');
  images.sort((a, b) => b.width * b.height - a.width * a.height)
    .forEach((i) => lines.push(`| ${rel(i.f)} | ${mb(i.size)} | ${i.width}×${i.height} | ${orient(i.width, i.height)} |`));
  lines.push('');
  const heavy = images.filter((i) => i.size > 600 * 1024);
  if (heavy.length) lines.push(`${heavy.length} image(s) over 600 KB: convert to WebP/AVIF at 1280 and 640 px for the site.`, '');
}

const simple = (title, arr, empty) => {
  lines.push(`## ${title}`, '');
  if (!arr.length) lines.push(empty, '');
  else { arr.forEach((x) => lines.push(`- ${rel(x.f)} (${mb(x.size)})${x.note ? `: ${x.note}` : ''}`)); lines.push(''); }
};
simple('Logos and vectors', vectors, 'None: ask for the logo as SVG. Until then use a text wordmark, never a made-up logo.');
simple('Fonts', fonts, 'None supplied: choose a pairing from references/design-direction.md.');
simple('Documents and data', docs, 'None: every fact on the site must come from the brief or a verified public source.');
simple('Other', other, 'None.');

const report = lines.join('\n');
const outFile = args.out ? path.resolve(args.out) : null;
if (outFile) fs.writeFileSync(outFile, report);
console.log(report);
if (outFile) console.log(`\nWritten to ${outFile}`);
