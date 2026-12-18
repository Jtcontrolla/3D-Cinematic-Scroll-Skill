#!/usr/bin/env node
/**
 * extract-frames: gridded, time-stamped frames and contact sheets for
 * studying a film and measuring hotspot keyframes.
 *
 *   node scripts/extract-frames.mjs <video> [options]
 *
 *   --every <s>     one frame every s seconds          (0.5)
 *   --from <s>      start time                          (0)
 *   --to <s>        end time                            (end of film)
 *   --out <dir>     output folder                       (.frames)
 *   --width <px>    frame width                         (960)
 *   --cols <n>      contact sheet columns               (4)
 *   --rows <n>      contact sheet rows                  (4)
 *   --no-grid       plain frames (for art direction)
 *
 * Every frame carries a 10 % grid with labelled lines and its exact time in
 * the corner, so a subject's box can be read straight off the image as
 * [time, left %, top %, right %, bottom %]: the hotspot keyframe format.
 *
 * Read the contact sheets first (an overview of the whole film), then open
 * single frames around the moments that matter.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, tool, run, probe, fail, ensureDir, even } from './_lib.mjs';

const args = parseArgs();
const input = args._[0];
if (!input) fail('Usage: node scripts/extract-frames.mjs <video> [--every 0.5] [--from 0] [--to 30] [--out .frames]');
if (!fs.existsSync(input)) fail(`Input not found: ${input}`);

const ffmpeg = tool('ffmpeg');
const info = probe(input);
const every = Number(args.every || 0.5);
const from = Number(args.from || 0);
const to = Math.min(Number(args.to || info.duration), info.duration);
const width = even(Number(args.width || 960));
const cols = Number(args.cols || 4);
const rows = Number(args.rows || 4);
const grid = !args['no-grid'];
const out = path.resolve(args.out || '.frames');
const framesDir = path.join(out, 'frames');
const sheetsDir = path.join(out, 'sheets');
ensureDir(framesDir);
ensureDir(sheetsDir);
for (const d of [framesDir, sheetsDir]) for (const f of fs.readdirSync(d)) fs.unlinkSync(path.join(d, f));

const height = even((width * info.height) / info.width);
const fontSize = Math.round(width / 40);

// Grid lines every 10 % with labels along the top and left edges.
const filters = [`trim=start=${from}:end=${to}`, `fps=1/${every}`, `scale=${width}:${height}`];
if (grid) {
  filters.push(`drawgrid=w=iw/10:h=ih/10:t=1:c=white@0.35`);
  filters.push(`drawbox=x=iw/2-1:y=0:w=2:h=ih:t=fill:c=white@0.25`, `drawbox=x=0:y=ih/2-1:w=iw:h=2:t=fill:c=white@0.25`);
  for (let i = 1; i < 10; i++) {
    const lbl = `${i * 10}`;
    filters.push(`drawtext=text='${lbl}':x=w*${i / 10}+3:y=3:fontsize=${Math.round(fontSize * 0.7)}:fontcolor=yellow:box=1:boxcolor=black@0.6`);
    filters.push(`drawtext=text='${lbl}':x=3:y=h*${i / 10}+3:fontsize=${Math.round(fontSize * 0.7)}:fontcolor=yellow:box=1:boxcolor=black@0.6`);
  }
}
filters.push(`drawtext=text='t=%{pts\\:flt}s':x=w-tw-8:y=h-th-8:fontsize=${fontSize}:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=6`);

console.log(`\nExtracting ${path.basename(input)}  ${from}–${to.toFixed(2)} s, one frame every ${every} s …`);
run(ffmpeg, [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', input,
  '-vf', filters.join(','), '-q:v', '3', '-frame_pts', '1', path.join(framesDir, '%d.jpg'),
]);

// Rename by time: pts counts in units of `every` seconds.
const files = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpg'))
  .map((f) => ({ f, k: Number(f.replace('.jpg', '')) }))
  .sort((a, b) => a.k - b.k);
const index = files.map(({ f, k }) => {
  const t = k * every;
  const name = `t${t.toFixed(2).padStart(7, '0')}s.jpg`;
  fs.renameSync(path.join(framesDir, f), path.join(framesDir, name));
  return { t, name };
});

// Contact sheets (tile) for an overview.
const per = cols * rows;
const sheets = [];
for (let i = 0; i < index.length; i += per) {
  const chunk = index.slice(i, i + per);
  const list = path.join(out, `sheet-${sheets.length}.txt`);
  fs.writeFileSync(list, chunk.map((c) => `file '${path.join(framesDir, c.name).replace(/\\/g, '/')}'`).join('\n'));
  const name = `sheet-${String(sheets.length + 1).padStart(2, '0')}_${chunk[0].t.toFixed(1)}-${chunk[chunk.length - 1].t.toFixed(1)}s.jpg`;
  run(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list,
    '-vf', `scale=${Math.round(width / 2)}:-2,tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3',
    path.join(sheetsDir, name),
  ]);
  fs.unlinkSync(list);
  sheets.push({ name, from: chunk[0].t, to: chunk[chunk.length - 1].t });
}

fs.writeFileSync(path.join(out, 'index.md'), `# Frames of ${path.basename(input)}

${info.width}×${info.height}, ${info.duration.toFixed(2)} s, ${info.fps.toFixed(2)} fps. One frame every ${every} s.
Grid lines are every 10 % of the frame. Read boxes as [time, left %, top %, right %, bottom %].

## Contact sheets (row by row, left to right)
${sheets.map((s) => `- sheets/${s.name}  (${s.from.toFixed(1)}–${s.to.toFixed(1)} s)`).join('\n')}

## Frames
${index.map((x) => `- frames/${x.name}`).join('\n')}
`);

console.log(`Done: ${index.length} frames, ${sheets.length} contact sheets in ${path.relative(process.cwd(), out) || '.'}
Open ${path.join(path.relative(process.cwd(), out) || '.', 'index.md')} for the list. Add ${path.relative(process.cwd(), out) || '.frames'}/ to .gitignore.\n`);
