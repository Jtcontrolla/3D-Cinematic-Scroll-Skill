# Installation and usage guide

This guide takes you from zero to your first cinematic scroll website with the **cinematic-scroll-site** skill for Claude Code.

---

## 1. Prerequisites

| Tool | Why | Check | Install |
|---|---|---|---|
| **Claude Code** | runs the skill | `claude --version` | https://claude.com/claude-code (CLI, desktop app, or IDE extension) |
| **Node.js 18+** and npm | the starter site and scripts | `node -v` | https://nodejs.org (LTS) |
| **FFmpeg** (with ffprobe) | encoding the film, extracting frames | `ffmpeg -version` | see below |
| **Git** | cloning (Option B only) | `git --version` | https://git-scm.com |

Install FFmpeg:

```powershell
# Windows
winget install Gyan.FFmpeg
```

```bash
# macOS
brew install ffmpeg
# Ubuntu / Debian
sudo apt install ffmpeg
```

Open a new terminal afterwards so `ffmpeg` is on your PATH. If you cannot change PATH, set `FFMPEG_PATH` and `FFPROBE_PATH` to the two executables instead.

---

## 2. Install the skill

Pick one option.

### Option A: Plugin marketplace (recommended, easy updates)

Inside Claude Code, type:

```
/plugin marketplace add Jtcontrolla/3D-Cinematic-Scroll-Skill
/plugin install cinematic-scroll-site@cinematic-scroll
```

Restart Claude Code if it asks. To update later:

```
/plugin marketplace update cinematic-scroll
```

### Option B: Personal skill (all your projects)

macOS / Linux:

```bash
git clone https://github.com/Jtcontrolla/3D-Cinematic-Scroll-Skill.git
mkdir -p ~/.claude/skills
cp -r 3D-Cinematic-Scroll-Skill/skills/cinematic-scroll-site ~/.claude/skills/
```

Windows (PowerShell):

```powershell
git clone https://github.com/Jtcontrolla/3D-Cinematic-Scroll-Skill.git
New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills" | Out-Null
Copy-Item -Recurse 3D-Cinematic-Scroll-Skill\skills\cinematic-scroll-site "$env:USERPROFILE\.claude\skills\"
```

### Option C: Project skill (one project, shared with your team via git)

From the root of your project:

```bash
mkdir -p .claude/skills
cp -r /path/to/3D-Cinematic-Scroll-Skill/skills/cinematic-scroll-site .claude/skills/
```

### Option D: No git

Download the ZIP from https://github.com/Jtcontrolla/3D-Cinematic-Scroll-Skill (Code → Download ZIP), unzip it, and copy the `skills/cinematic-scroll-site` folder into `~/.claude/skills/` (Windows: `%USERPROFILE%\.claude\skills\`).

### Check it is installed

Start Claude Code and ask:

```
What skills do you have for building cinematic scroll websites?
```

Claude should mention **cinematic-scroll-site**. You can also invoke it directly with `/cinematic-scroll-site`.

---

## 3. Build your first site

1. **Make a project folder and put your assets in it**, for example:

   ```
   my-site/
     assets/
       film.mp4        ← the continuous video (required for the real thing)
       logo.svg
       photos/…
       brand-facts.md  ← specs, history, contact details you want published
   ```

2. **Open Claude Code in that folder** and describe what you want, for example:

   ```
   Use the cinematic-scroll-site skill to build a premium cinematic scroll website
   for Atelier Nord, a Copenhagen furniture studio. Film: assets/film.mp4.
   Logo: assets/logo.svg. Photos: assets/photos. Make every piece of furniture
   in the film clickable. Monochrome, editorial, calm.
   ```

   For a fuller brief, copy [`skills/cinematic-scroll-site/references/brief-template.md`](skills/cinematic-scroll-site/references/brief-template.md), fill it in, and paste it.

3. **What Claude will do**: inventory your assets, look through the film (contact sheets), set the art direction, encode the film for smooth scrubbing, plan which part of the film plays under each section, build the site, place hotspots on the subjects in the video, write the content (only verified facts), animate it, and test it (`npm run check`, a production build, and the browser).

4. **Run it yourself**:

   ```bash
   npm install
   npm run dev
   ```

   Open the printed URL (usually http://localhost:5173).

### No film yet?

Ask Claude to scaffold with the demo film, or run it yourself:

```bash
node ~/.claude/skills/cinematic-scroll-site/scripts/scaffold.mjs my-site --name "My Brand" --demo
cd my-site
npm install
npm run dev
```

(With the plugin install, the skill folder is inside Claude Code's plugin directory; asking Claude to "scaffold the cinematic starter with the demo film" is the simplest route.)

The demo film (about 3 minutes to render) has three moving shapes whose hotspots already work, so you can explore the whole experience before your footage arrives.

---

## 4. Working on the site

| Task | How |
|---|---|
| Replace the film | `npm run video -- assets/film.mp4 --stills "4,12,20"` then paste the printed `sources` into `src/content/site.js` |
| See the film as frames | `npm run frames -- assets/film.mp4 --every 0.5` → open `.frames/sheets/` |
| See hotspot boxes and film time | open `http://localhost:5173/?debug` |
| Create a hotspot keyframe | in `?debug`, scroll to the moment, hold **Shift** and drag over the subject: the keyframe is printed in the browser console and copied |
| Edit subjects (cards, tooltips, panels) | `src/content/subjects.js` |
| Edit hotspots | `src/content/hotspots.js` |
| Edit page copy, SEO, logo | `index.html` |
| Edit colours and fonts | `src/styles/tokens.css` |
| Check before launch | `npm run check` (must show 0 errors) and `npm run build` |
| Deploy | upload `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages) |

Testing flags: `?fine` forces mouse behaviour, `?still` forces reduced motion, `?debug` shows hotspot boxes.

---

## 5. Troubleshooting

| Problem | Fix |
|---|---|
| Claude does not use the skill | name it: "use the cinematic-scroll-site skill", or type `/cinematic-scroll-site`; check the folder is `~/.claude/skills/cinematic-scroll-site/SKILL.md` |
| `ffmpeg was not found` | install FFmpeg (section 1), open a new terminal, or set `FFMPEG_PATH` / `FFPROBE_PATH` |
| Scrubbing is jerky | re-encode with `npm run video -- <film>`; never use the raw camera file |
| The page shows only a still image | the film failed to load: check the paths in `src/content/site.js` and that the files are in `public/media/` |
| `npm run check` fails on "demo" | expected until the demo content is replaced and `data-template-demo` is removed from `<html>` |

More: [`skills/cinematic-scroll-site/references/troubleshooting.md`](skills/cinematic-scroll-site/references/troubleshooting.md).

---

## 6. Uninstall

- Plugin: `/plugin uninstall cinematic-scroll-site@cinematic-scroll`
- Personal skill: delete `~/.claude/skills/cinematic-scroll-site`
- Project skill: delete `.claude/skills/cinematic-scroll-site`
