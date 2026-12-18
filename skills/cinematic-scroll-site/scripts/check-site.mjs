#!/usr/bin/env node
/**
 * check-site: static QA for a cinematic scroll site built from the template.
 *
 *   node scripts/check-site.mjs [project-dir] [--allow-demo]
 *
 * Fails (exit 1) on anything that would ship broken: demo content left in,
 * more than one <video>, film slices outside the film, hotspots pointing at
 * nothing or never visible, missing media, dead in-page links, images
 * without alt text, missing SEO basics, placeholder text. Warns about
 * specs without a source and other things a human should confirm.
 *
 * This complements, not replaces, testing in a real browser
 * (references/qa-checklist.md).
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseArgs } from './_lib.mjs';

const args = parseArgs();
const root = path.resolve(args._[0] || '.');
const errors = [];
const warns = [];
const ok = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);

const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const rawHtml = read(path.join(root, 'index.html'));
if (!rawHtml) { console.error(`No index.html in ${root}`); process.exit(1); }
const html = rawHtml.replace(/<!--[\s\S]*?-->/g, ''); // comments never count
const pub = (u) => path.join(root, 'public', decodeURI(u.split(/[?#]/)[0]).replace(/^\//, ''));
const isLocal = (u) => u && u.startsWith('/') && !u.startsWith('//') && !u.startsWith('/src/');

async function load(rel) {
  const f = path.join(root, rel);
  if (!fs.existsSync(f)) return null;
  try { return await import(pathToFileURL(f).href + `?t=${Date.now()}`); }
  catch (e) { err(`${rel} does not load: ${e.message}`); return null; }
}
const site = await load('src/content/site.js');
const subj = await load('src/content/subjects.js');
const hs = await load('src/content/hotspots.js');
const subjects = subj?.subjects || [];
const hotspots = hs?.hotspots || [];

/* ---------------------------------------------------------- demo / placeholders */
if (/<html[^>]*data-template-demo/.test(html)) {
  (args['allow-demo'] ? warn : err)('index.html still has data-template-demo: replace the demo content, then remove the attribute.');
}
const contentFiles = ['index.html', 'src/content/site.js', 'src/content/subjects.js', 'src/content/hotspots.js'];
for (const rel of contentFiles) {
  const src = read(path.join(root, rel)) || '';
  const body = rel.endsWith('.js') ? src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '') : src.replace(/<!--[\s\S]*?-->/g, '');
  const m = body.match(/lorem ipsum|\bTODO\b|\bTBD\b|__[A-Z]+__|\[\[.+?\]\]|\bplaceholder text\b/i);
  if (m) err(`${rel} contains placeholder text: "${m[0]}"`);
  if (!args['allow-demo'] && /Demo subject|\(demo\)|demo film/i.test(body)) err(`${rel} still contains demo wording.`);
}

/* ---------------------------------------------------------- film */
const videos = html.match(/<video\b/g) || [];
if (videos.length !== 1) err(`index.html must contain exactly one <video> (found ${videos.length}).`);
else ok.push('one <video> element');

let duration = null;
const sources = site?.film?.sources || {};
for (const [k, u] of Object.entries(sources)) {
  if (!u) continue;
  if (!fs.existsSync(pub(u))) err(`film.sources.${k} not found: public${u}`);
}
const manifest = fs.existsSync(path.join(root, 'public/media'))
  ? fs.readdirSync(path.join(root, 'public/media')).find((f) => f.endsWith('.manifest.json'))
  : null;
if (manifest) duration = JSON.parse(fs.readFileSync(path.join(root, 'public/media', manifest), 'utf8')).duration;
else if (sources.large && fs.existsSync(pub(sources.large))) {
  const r = spawnSync(process.env.FFPROBE_PATH || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', pub(sources.large)], { encoding: 'utf8' });
  if (r.status === 0) duration = Number(r.stdout.trim());
}
if (duration) ok.push(`film duration ${duration.toFixed(2)} s`);
else warn('Film duration unknown (no manifest, no ffprobe): time ranges were not checked against it.');
if (site?.film?.poster && !fs.existsSync(pub(site.film.poster))) err(`film.poster not found: public${site.film.poster}`);

/* ---------------------------------------------------------- slices */
const slices = [...html.matchAll(/<section\b[^>]*data-video="([^"]+)"[^>]*>/g)].map((m) => {
  const id = (m[0].match(/\bid="([^"]+)"/) || [])[1] || '(no id)';
  const [a, b] = m[1].split(',').map(Number);
  return { id, t0: a, t1: Number.isFinite(b) ? b : a };
});
if (!slices.length) err('No <section data-video="t0,t1"> found: the film will not move.');
slices.forEach((s, i) => {
  if (!Number.isFinite(s.t0)) err(`#${s.id}: data-video is not a number.`);
  if (duration && (s.t0 > duration + 0.01 || s.t1 > duration + 0.01)) err(`#${s.id}: data-video ${s.t0},${s.t1} is past the end of the film (${duration.toFixed(2)} s).`);
  if (i && s.t0 < slices[i - 1].t1 - 0.01) warn(`#${s.id}: starts at ${s.t0} s, before the previous section ends (${slices[i - 1].t1} s). Intentional rewind?`);
});
if (slices.length) ok.push(`${slices.length} film slices, ${slices[0].t0}–${slices[slices.length - 1].t1} s`);
if (duration && slices.length && slices[slices.length - 1].t1 < duration - 1.5) warn(`The last slice ends at ${slices[slices.length - 1].t1} s; the film runs to ${duration.toFixed(1)} s. The ending is never shown.`);
const covered = (a, b) => slices.some((s) => Math.max(Math.min(s.t0, s.t1), a) <= Math.min(Math.max(s.t0, s.t1), b));

/* ---------------------------------------------------------- subjects */
const ids = new Set();
for (const s of subjects) {
  if (!s.id) err('A subject has no id.');
  if (ids.has(s.id)) err(`Duplicate subject id "${s.id}".`);
  ids.add(s.id);
  if (!s.name) err(`Subject "${s.id}" has no name.`);
  for (const im of [s.image, ...(s.gallery || [])].filter(Boolean)) {
    if (!im.alt) err(`Subject "${s.id}": an image has no alt text.`);
    if (isLocal(im.src) && !fs.existsSync(pub(im.src))) err(`Subject "${s.id}": image not found public${im.src}`);
  }
  for (const sp of s.specs || []) {
    if (sp.value !== null && sp.value !== undefined && sp.value !== '' && !sp.source) warn(`Subject "${s.id}": spec "${sp.label}" has no source. Publish only verified figures.`);
  }
  for (const c of s.ctas || []) if (!c.href || c.href === '#') err(`Subject "${s.id}": CTA "${c.label}" has no destination.`);
  if (Number.isFinite(s.time) && duration && s.time > duration) err(`Subject "${s.id}": time ${s.time} s is past the end of the film.`);
  if (Number.isFinite(s.time) && slices.length && !covered(s.time, s.time)) warn(`Subject "${s.id}": time ${s.time} s is not inside any section slice, so "See it in the film" lands nearby, not on it.`);
}
if (subjects.length) ok.push(`${subjects.length} subjects`);

/* ---------------------------------------------------------- hotspots */
const hsIds = new Set();
for (const h of hotspots) {
  const tag = `Hotspot "${h.id}"`;
  if (hsIds.has(h.id)) err(`Duplicate hotspot id "${h.id}".`);
  hsIds.add(h.id);
  if (!ids.has(h.subject)) err(`${tag} points to unknown subject "${h.subject}".`);
  const k = h.keyframes || [];
  if (!k.length) { err(`${tag} has no keyframes.`); continue; }
  k.forEach((f, i) => {
    if (f.length !== 5 || f.some((n) => !Number.isFinite(n))) err(`${tag} keyframe ${i} must be [t, left, top, right, bottom].`);
    const [t, l, tp, r, b] = f;
    if ([l, tp, r, b].some((n) => n < -5 || n > 105)) err(`${tag} keyframe ${i}: percentages must be 0–100 of the video frame.`);
    if (r <= l || b <= tp) err(`${tag} keyframe ${i}: right must exceed left and bottom must exceed top.`);
    if (i && t < k[i - 1][0]) err(`${tag}: keyframes are not sorted by time.`);
    if (duration && t > duration + 0.01) err(`${tag}: keyframe at ${t} s is past the end of the film.`);
    if (r - l < 3 || b - tp < 3) warn(`${tag} keyframe ${i}: box is under 3 % of the frame, hard to hit on a phone.`);
  });
  if (slices.length && !covered(k[0][0], k[k.length - 1][0])) err(`${tag} (${k[0][0]}–${k[k.length - 1][0]} s) is never visible: no section slice covers that time.`);
}
if (hotspots.length) ok.push(`${hotspots.length} hotspots`);
else warn('No hotspots defined.');
const orphan = subjects.filter((s) => !hotspots.some((h) => h.subject === s.id));
if (orphan.length) warn(`Subjects without a hotspot (reachable from the page only): ${orphan.map((s) => s.id).join(', ')}`);

/* ---------------------------------------------------------- chapters, gallery, news */
for (const c of site?.chapters || []) if (duration && c.t > duration) err(`Chapter "${c.name}" at ${c.t} s is past the end of the film.`);
for (const g of site?.gallery || []) {
  const im = g.image || g;
  if (!im.alt) err(`Gallery item "${g.title}" has no alt text.`);
  if (isLocal(im.src) && !fs.existsSync(pub(im.src))) err(`Gallery image not found: public${im.src}`);
}
for (const n of site?.news || []) {
  if (n.href === '#' || n.href === '') err(`News "${n.title}": href must be a real URL or null.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date || '')) err(`News "${n.title}": date must be YYYY-MM-DD.`);
}

/* ---------------------------------------------------------- links, images, SEO */
const idsInHtml = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
for (const m of html.matchAll(/href="([^"]*)"/g)) {
  const h = m[1];
  if (h === '#' || h === '') err('index.html has an empty link (href="#" or ""): give it a destination or make it a <button>.');
  else if (h.startsWith('#') && !idsInHtml.has(h.slice(1))) err(`Dead in-page link ${h}: no element with that id.`);
  else if (isLocal(h) && !fs.existsSync(pub(h))) err(`Linked file not found: public${h}`);
}
for (const m of html.matchAll(/\b(?:src|poster)="([^"]+)"/g)) if (isLocal(m[1]) && !fs.existsSync(pub(m[1]))) err(`Missing asset: public${m[1]}`);
for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) err(`<img> without alt: ${m[0].slice(0, 80)}…`);
if (!/<html[^>]*\blang="/.test(html)) err('<html> needs a lang attribute.');
if (!/<title>[^<]{10,}<\/title>/.test(html)) err('Missing or too short <title>.');
const desc = html.match(/<meta name="description" content="([^"]*)"/);
if (!desc) err('Missing meta description.');
else if (desc[1].length < 70 || desc[1].length > 170) warn(`Meta description is ${desc[1].length} characters (aim for 70–160).`);
if (!/name="viewport"/.test(html)) err('Missing viewport meta.');
if (!/property="og:title"/.test(html)) err('Missing og:title.');
if (!/rel="canonical"/.test(html)) warn('No canonical link: add <link rel="canonical" href="https://…/"> once the domain is known.');
if (/property="og:image" content="\//.test(html)) warn('og:image is relative: social networks need an absolute URL once the domain is known.');
const h1s = (html.match(/<h1\b/g) || []).length;
if (h1s !== 1) err(`index.html should have exactly one <h1> (found ${h1s}).`);
if (!/class="skip"/.test(html)) warn('No skip link.');

/* ---------------------------------------------------------- weight */
if (sources.large && fs.existsSync(pub(sources.large))) {
  const size = fs.statSync(pub(sources.large)).size / 1024 / 1024;
  if (size > 25) warn(`Desktop film is ${size.toFixed(1)} MB: aim for under ~15 MB (prepare-video.mjs --crf 27 --large 1600).`);
  else ok.push(`desktop film ${size.toFixed(1)} MB`);
}

/* ---------------------------------------------------------- report */
console.log(`\ncheck-site: ${root}\n`);
ok.forEach((m) => console.log(`  ✓ ${m}`));
warns.forEach((m) => console.log(`  ⚠ ${m}`));
errors.forEach((m) => console.log(`  ✖ ${m}`));
console.log(`\n${errors.length} error(s), ${warns.length} warning(s).\n`);
process.exit(errors.length ? 1 : 0);
