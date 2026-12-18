#!/usr/bin/env node
/**
 * make-demo-film: generates a 36 s placeholder film so the template runs
 * before the real footage arrives. Three pale "subjects" cross a dark
 * gradient on known paths; the template's hotspots match them exactly,
 * which makes it a test bench for the scroll and hotspot engine.
 *
 *   node scripts/make-demo-film.mjs [--out public/media]
 *
 * Writes film-1920.mp4, film-960.mp4, poster.webp and demo/still-NN-*.webp.
 * Replace all of it with the real film (prepare-video.mjs) before launch.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs, tool, run, ensureDir } from './_lib.mjs';

const args = parseArgs();
const out = path.resolve(args.out || 'public/media');
const ffmpeg = tool('ffmpeg');
ensureDir(out);

const W = 1920, H = 1080, D = 36, R = 30;
const master = path.join(os.tmpdir(), `cinematic-demo-master-${process.pid}.mp4`);

// Subject paths (fractions of the frame). Keep in sync with src/content/hotspots.js.
//   Aster  6-14 s  x 0.12 → 0.58, y 0.42, w 0.26, h 0.24
//   Vela  16-24 s  x 0.62 → 0.32, y 0.30 → 0.25, w 0.16 → 0.28, h 0.22 → 0.42
//   Orin  26-34 s  x 0.70 → 0.20, y 0.55, w 0.18, h 0.20
const p = (a, b) => `clip((t-${a})/${b - a},0,1)`;
const subject = (w, h) => `color=c=0xe9e9e6:s=${w}x${h}:r=${R}:d=${D},drawbox=x=0:y=ih*0.62:w=iw:h=ih*0.1:t=fill:c=0x9a9a9e,drawbox=x=iw*0.08:y=ih*0.18:w=iw*0.5:h=ih*0.26:t=fill:c=0x3a3a3f`;

const filter = [
  `[1]format=rgba[a]`,
  `[2]scale=w='trunc(${W}*(0.16+0.12*${p(16, 24)})/2)*2':h='trunc(${H}*(0.22+0.20*${p(16, 24)})/2)*2':eval=frame,format=rgba[b]`,
  `[3]format=rgba[c]`,
  `[0][a]overlay=x='${W}*(0.12+0.46*${p(6, 14)})':y=${H * 0.42}:enable='between(t,6,14)':eval=frame[v1]`,
  `[v1][b]overlay=x='${W}*(0.62-0.30*${p(16, 24)})':y='${H}*(0.30-0.05*${p(16, 24)})':enable='between(t,16,24)':eval=frame[v2]`,
  `[v2][c]overlay=x='${W}*(0.70-0.50*${p(26, 34)})':y=${H * 0.55}:enable='between(t,26,34)':eval=frame[v3]`,
  `[v3]vignette=PI/5,format=yuv420p[out]`,
].join(';');

console.log('\nRendering the demo film (36 s) …');
run(ffmpeg, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'lavfi', '-i', `gradients=s=${W}x${H}:r=${R}:d=${D}:speed=0.004:c0=0x050506:c1=0x26262b:c2=0x0d0d10:nb_colors=3:type=radial`,
  '-f', 'lavfi', '-i', subject(Math.round(W * 0.26), Math.round(H * 0.24)),
  '-f', 'lavfi', '-i', subject(Math.round(W * 0.16), Math.round(H * 0.22)),
  '-f', 'lavfi', '-i', subject(Math.round(W * 0.18), Math.round(H * 0.2)),
  '-filter_complex', filter, '-map', '[out]', '-t', String(D),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', master,
]);

const here = path.dirname(fileURLToPath(import.meta.url));
const r = spawnSync(process.execPath, [
  path.join(here, 'prepare-video.mjs'), master,
  '--out', out, '--name', 'film', '--large', '1920', '--small', '960', '--crf', '24', '--preset', 'veryfast',
  '--poster', '1', '--stills', '1,10,21,30,35.5', '--still-dir', path.join(out, 'demo'),
], { stdio: 'inherit' });
fs.rmSync(master, { force: true });
if (r.status !== 0) process.exit(r.status || 1);
console.log('Demo film ready. Replace it with the real footage before launch.\n');
