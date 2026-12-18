// Shared helpers for the cinematic-scroll scripts. Node 18+, no dependencies.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** Minimal flag parser: --key value, --flag, positional args. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

export function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

/** Resolve ffmpeg/ffprobe from FFMPEG_PATH/FFPROBE_PATH or PATH. */
export function tool(name) {
  const env = process.env[`${name.toUpperCase()}_PATH`];
  const bin = env || name;
  const r = spawnSync(bin, ['-version'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) {
    fail(`${name} was not found. Install FFmpeg (https://ffmpeg.org/download.html) and make sure "${name}" is on PATH,
  or set ${name.toUpperCase()}_PATH. Windows: winget install Gyan.FFmpeg · macOS: brew install ffmpeg · Linux: apt install ffmpeg`);
  }
  return bin;
}

/** Run a command; throw with stderr on failure. */
export function run(bin, args, { quiet = true } = {}) {
  const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 1024 * 1024 * 64 });
  if (r.status !== 0) {
    const err = (r.stderr || '').split('\n').slice(-25).join('\n');
    throw new Error(`${path.basename(bin)} failed:\n${err}`);
  }
  if (!quiet && r.stderr) process.stderr.write(r.stderr);
  return r.stdout;
}

/** ffprobe a media file into a compact summary. */
export function probe(file) {
  const ffprobe = tool('ffprobe');
  const json = JSON.parse(
    run(ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file])
  );
  const v = json.streams.find((s) => s.codec_type === 'video');
  const a = json.streams.find((s) => s.codec_type === 'audio');
  const rate = (r) => {
    if (!r) return 0;
    const [n, d] = r.split('/').map(Number);
    return d ? n / d : n;
  };
  return {
    file,
    size: Number(json.format.size) || fs.statSync(file).size,
    duration: Number(json.format.duration) || Number(v?.duration) || 0,
    bitrate: Number(json.format.bit_rate) || 0,
    width: v?.width || 0,
    height: v?.height || 0,
    fps: rate(v?.avg_frame_rate) || rate(v?.r_frame_rate),
    codec: v?.codec_name || null,
    pixFmt: v?.pix_fmt || null,
    frames: Number(v?.nb_frames) || 0,
    hasAudio: !!a,
    isImage: !!v && (json.format.format_name || '').match(/image2|png_pipe|jpeg_pipe|webp_pipe|svg/) !== null,
  };
}

/** Keyframe timestamps of a video (for GOP / scrub-readiness checks). */
export function keyframes(file) {
  const ffprobe = tool('ffprobe');
  const out = run(ffprobe, [
    '-v', 'error', '-select_streams', 'v:0', '-skip_frame', 'nokey',
    '-show_entries', 'frame=pts_time,best_effort_timestamp_time', '-of', 'csv=p=0', file,
  ]);
  return out
    .split(/\r?\n/)
    .map((l) => Number(l.split(',').find((x) => x && x !== 'N/A')))
    .filter((n) => Number.isFinite(n));
}

export const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
export const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });
export const even = (n) => Math.max(2, Math.round(n / 2) * 2);
