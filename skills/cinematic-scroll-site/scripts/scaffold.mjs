#!/usr/bin/env node
/**
 * scaffold: copy the cinematic scroll template into a project.
 *
 *   node <skill>/scripts/scaffold.mjs <target-dir> [--name "Brand"] [--force] [--demo]
 *
 *   --name    replaces the demo brand name (Monolith) in index.html
 *   --force   overwrite files that already exist (default: keep them)
 *   --demo    also render the demo film (needs FFmpeg), so it runs at once
 *
 * Copies template/ and the project-side scripts (prepare-video, extract-frames,
 * check-site, make-demo-film, inspect-assets) into <target>/scripts.
 * Existing files are never overwritten without --force.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs, fail } from './_lib.mjs';

const args = parseArgs();
const target = args._[0];
if (!target) fail('Usage: node scripts/scaffold.mjs <target-dir> [--name "Brand"] [--force] [--demo]');

const here = path.dirname(fileURLToPath(import.meta.url));
const skill = path.resolve(here, '..');
const dest = path.resolve(target);
const force = !!args.force;
const created = [];
const kept = [];

function copy(from, to) {
  const st = fs.statSync(from);
  if (st.isDirectory()) {
    if (/node_modules|dist|\.frames/.test(path.basename(from))) return;
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f));
    return;
  }
  if (fs.existsSync(to) && !force) { kept.push(path.relative(dest, to)); return; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  created.push(path.relative(dest, to));
}

copy(path.join(skill, 'template'), dest);
for (const f of ['_lib.mjs', 'prepare-video.mjs', 'extract-frames.mjs', 'check-site.mjs', 'make-demo-film.mjs', 'inspect-assets.mjs']) {
  copy(path.join(here, f), path.join(dest, 'scripts', f));
}

// .gitignore
const gi = path.join(dest, '.gitignore');
const want = ['node_modules', 'dist', '.frames', '.DS_Store'];
const have = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
const missing = want.filter((w) => !have.split(/\r?\n/).includes(w));
if (missing.length) fs.writeFileSync(gi, `${have}${have && !have.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`);

if (args.name && typeof args.name === 'string') {
  const idx = path.join(dest, 'index.html');
  if (created.includes('index.html')) {
    const brand = args.name.trim();
    const src = fs.readFileSync(idx, 'utf8')
      .replace(/MONOLITH/g, brand.toUpperCase())
      .replace(/Monolith/g, brand);
    fs.writeFileSync(idx, src);
  }
  const pkg = path.join(dest, 'package.json');
  if (created.includes('package.json')) {
    const j = JSON.parse(fs.readFileSync(pkg, 'utf8'));
    j.name = args.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || j.name;
    fs.writeFileSync(pkg, JSON.stringify(j, null, 2) + '\n');
  }
}

console.log(`\nScaffolded into ${dest}`);
console.log(`  ${created.length} file(s) written${kept.length ? `, ${kept.length} existing file(s) kept (use --force to overwrite):` : ''}`);
kept.slice(0, 20).forEach((k) => console.log(`    kept ${k}`));

if (args.demo) {
  const r = spawnSync(process.execPath, [path.join(dest, 'scripts', 'make-demo-film.mjs'), '--out', path.join(dest, 'public', 'media')], { stdio: 'inherit', cwd: dest });
  if (r.status !== 0) console.warn('Demo film was not rendered (is FFmpeg installed?). The site falls back to a still poster.');
}

console.log(`
Next
  cd "${path.relative(process.cwd(), dest) || '.'}"
  npm install
  ${args.demo ? '' : 'npm run demo-film            # optional placeholder film\n  '}npm run dev
`);
