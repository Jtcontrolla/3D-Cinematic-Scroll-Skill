#!/usr/bin/env node
/**
 * prepare-video: turn a source film into scrub-ready web encodes.
 *
 *   node scripts/prepare-video.mjs <input.mp4> [options]
 *
 *   --out <dir>          output folder                     (public/media)
 *   --name <base>        file base name                    (film)
 *   --large <px>         desktop width                     (1920, never upscaled)
 *   --small <px>         mobile / touch width              (960)
 *   --crf <n>            x264 quality, lower = better      (23; small gets +3)
 *   --gop <n>            keyframe interval in frames       (8)
 *   --fps <n>            output frame rate                 (source, capped at 30)
 *   --poster <s>         poster frame time                 (0.5)
 *   --stills <list>      extra stills, e.g. "4,12.5,30"    (none)
 *   --still-dir <dir>    where stills go                   (<out>/stills)
 *   --still-widths <l>   widths for stills                 (1280,640)
 *   --trim <a,b>         keep only a..b seconds            (whole film)
 *   --preset <p>         x264 preset                       (slow; veryfast for drafts)
 *
 * Why these settings: browsers can only show a frame by decoding from the
 * previous keyframe. A keyframe every 8 frames, no B-frames and no audio
 * make every seek cheap, which is what makes scrubbing smooth in both
 * directions. faststart puts the index first so metadata arrives at once.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, tool, run, probe, keyframes, fail, mb, ensureDir, even } from './_lib.mjs';

const args = parseArgs();
const input = args._[0];
if (!input) fail('Usage: node scripts/prepare-video.mjs <input.mp4> [--out public/media] [--name film]');
if (!fs.existsSync(input)) fail(`Input not found: ${input}`);

const ffmpeg = tool('ffmpeg');
const out = path.resolve(args.out || 'public/media');
const name = args.name || 'film';
const crf = Number(args.crf || 23);
const gop = Number(args.gop || 8);
const preset = String(args.preset || 'slow');
const stillWidths = String(args['still-widths'] || '1280,640').split(',').map(Number).filter(Boolean);
const stillDir = path.resolve(args['still-dir'] || path.join(out, 'stills'));
ensureDir(out);

const src = probe(input);
if (!src.width) fail('No video stream found in the input.');
const fps = Math.min(Number(args.fps) || src.fps || 30, 30);
const [trimA, trimB] = args.trim ? String(args.trim).split(',').map(Number) : [null, null];

console.log(`\nSource  ${path.basename(input)}  ${src.width}×${src.height}  ${src.fps.toFixed(2)} fps  ${src.duration.toFixed(2)} s  ${mb(src.size)}${src.hasAudio ? '  (audio will be removed)' : ''}`);

const largeW = Math.min(Number(args.large || 1920), src.width);
const smallW = Math.min(Number(args.small || 960), largeW);

function encode(width, file, q) {
  const vf = [`scale=${even(width)}:-2:flags=lanczos`, `fps=${fps}`, 'format=yuv420p'].join(',');
  const a = ['-hide_banner', '-loglevel', 'error', '-y'];
  if (trimA !== null) a.push('-ss', String(trimA));
  a.push('-i', input);
  if (trimB !== null) a.push('-t', String(trimB - (trimA || 0)));
  a.push(
    '-an', '-vf', vf,
    '-c:v', 'libx264', '-preset', preset, '-profile:v', 'high', '-crf', String(q),
    '-g', String(gop), '-keyint_min', String(gop), '-bf', '0', '-sc_threshold', '0',
    '-movflags', '+faststart', file
  );
  const t0 = Date.now();
  run(ffmpeg, a);
  return (Date.now() - t0) / 1000;
}

function still(time, width, file) {
  run(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-ss', String(time), '-i', input,
    '-frames:v', '1', '-vf', `scale=${even(width)}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', file,
  ]);
}

const largeFile = path.join(out, `${name}-${largeW}.mp4`);
const smallFile = path.join(out, `${name}-${smallW}.mp4`);

console.log(`Encode  ${path.basename(largeFile)} …`);
const s1 = encode(largeW, largeFile, crf);
console.log(`Encode  ${path.basename(smallFile)} …`);
const s2 = smallW !== largeW ? encode(smallW, smallFile, crf + 3) : 0;

const posterT = Number(args.poster ?? 0.5) + (trimA || 0);
const posterFile = path.join(out, 'poster.webp');
still(posterT, Math.min(largeW, 1920), posterFile);

const stills = [];
if (args.stills) {
  ensureDir(stillDir);
  String(args.stills).split(',').map(Number).filter(Number.isFinite).forEach((t, i) => {
    const n = String(i + 1).padStart(2, '0');
    stillWidths.forEach((w) => {
      const f = path.join(stillDir, `still-${n}-${w}.webp`);
      still(t + (trimA || 0), Math.min(w, src.width), f);
      stills.push({ time: t, width: w, file: f });
    });
  });
}

const large = probe(largeFile);
const small = smallW !== largeW ? probe(smallFile) : large;
const kf = keyframes(largeFile);
const maxGap = kf.reduce((m, t, i) => (i ? Math.max(m, t - kf[i - 1]) : m), 0);

const rel = (f) => '/' + path.relative(path.resolve('public'), f).split(path.sep).join('/');
const manifest = {
  source: path.basename(input),
  duration: Number(large.duration.toFixed(3)),
  width: large.width,
  height: large.height,
  aspect: Number((large.width / large.height).toFixed(4)),
  fps,
  keyframeInterval: Number(maxGap.toFixed(3)),
  sources: { large: rel(largeFile), small: rel(smallFile) },
  poster: rel(posterFile),
  stills: stills.map((s) => ({ time: s.time, width: s.width, src: rel(s.file) })),
};
fs.writeFileSync(path.join(out, `${name}.manifest.json`), JSON.stringify(manifest, null, 2));

console.log(`
Done
  ${path.basename(largeFile)}  ${large.width}×${large.height}  ${mb(large.size)}  (${s1.toFixed(1)} s)
  ${path.basename(smallFile)}  ${small.width}×${small.height}  ${mb(small.size)}  (${s2.toFixed(1)} s)
  poster.webp${stills.length ? `  + ${stills.length} stills in ${path.relative(process.cwd(), stillDir)}` : ''}
  duration ${manifest.duration} s · max keyframe gap ${manifest.keyframeInterval} s

Put this in src/content/site.js:
  sources: { large: '${manifest.sources.large}', small: '${manifest.sources.small}' },
  poster: '${manifest.poster}',
`);
if (large.size > 25 * 1024 * 1024) console.warn(`⚠ The desktop encode is ${mb(large.size)}. Aim for under ~15 MB: raise --crf (26-28), lower --large (1600), or --trim.`);
if (maxGap > 0.5) console.warn('⚠ Keyframes are far apart; scrubbing will stutter. Lower --gop.');
