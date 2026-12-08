# Personal website

A plain HTML and CSS site with no build step, ready for GitHub Pages.

```
index.html                         Home
research.html                      Research
music.html                         Music
teaching.html                      Teaching
projects/index.html                Projects
projects/color-code-lab/index.html Color code lab (interactive companion)
assets/style.css                   Shared styles
.nojekyll                          Tells GitHub Pages to serve the files as they are
```

## Fill in your details

The research, teaching guides, portrait, email, and GitHub links are populated. Before publishing, add your CV at `assets/cv.pdf` and replace `[id]` in the homepage Google Scholar URL. Music and Projects navigation remain hidden until ready.

## Local preview and motion

Run `python3 -m http.server 8000` from this folder and open http://localhost:8000/.

The shared stream renderer (`assets/stream-shader.js`) drifts slowly, previews topics on hover or keyboard focus, and falls back to Canvas 2D when WebGL is unavailable or compilation fails. The pause button freezes stream time. Reduced-motion preferences start the artwork still and apply immediately when changed; rendering also stops while the stream is off screen or the page is hidden.

On the homepage, `assets/content-threads.js` draws broad, translucent ribbons through the page background toward the related content. Their changing widths and thin darker center lines evoke adaptive prediction intervals; they are navigation artwork, not plots of research results. Topic links jump to the matching section. Hover or focus emphasizes a stream, speeds up its downstream pulse, and adds a small moving fluctuation to the center line. Matching entries brighten. Pause streams and reduced-motion settings stop the animation; inactive center lines request no animation frames. Geometry is measured again when fonts or page dimensions change.

Underlined concepts open definitions and suggested interactions in the actual research widgets, with direct links to stable widget anchors. Hover, focus, or tap opens an explanation; Tab reaches its lab link; Escape, the close control, or a second tap dismisses it. Relative destinations work from both top-level and nested research pages. The shared navigation marker follows hover/focus and returns to the current page.

## Publish on GitHub Pages

1. On GitHub, create a new public repository named `<username>.github.io`, using your username in lowercase.
2. Upload the contents of this folder to the top level of the repository, including the hidden `.nojekyll` file. On the repository page, use Add file → Upload files, or push with git.
3. In the repository, go to Settings → Pages. Under Build and deployment, choose Deploy from a branch, branch `main`, folder `/ (root)`, and save.
4. Changes can take up to 10 minutes to appear. The site will be at `https://<username>.github.io/`.

Before pushing changes to local stylesheets or JavaScript, run `node tools/version-assets.cjs` and include the updated HTML in the commit. It adds a short content hash to each local CSS/JS URL, so a new deployment requests changed files instead of combining new markup with an older cached layout or animation script. Relative paths work at both a user-site root and a project-site subdirectory. The checked-in files deploy directly; GitHub Pages needs no runtime or custom server. The Stats 100C authoring command refreshes these versions automatically. `node tools/version-assets.cjs --check` verifies that the references are current.

## Adding a project

Create a folder under `projects/` containing an `index.html`, then add a card for it in `projects/index.html`.

## Teaching

The teaching index presents a single **Courses taught** list with subject filters and a study-guide link for each professor-specific offering. Course summaries are grounded in the discussion notes and R/Quarto materials in the PhD-year folders; the development source map is `.impeccable/review/teaching-content/course-evidence.json`.

The Stats 100C guides start with `teaching/stats100c-core/least-squares.html`, then branch into five ordered modules per instructor. Each module states its prerequisites, defines its notation, develops a concrete example and diagram, and includes a targeted widget plus two substantial multipart questions with hints and worked reasoning. The shared lesson adds three widgets and three questions. All examples, diagrams, and solutions remain readable without JavaScript. Module math uses static HTML rather than an external renderer.

Author the ten instructor modules in `tools/stats100c-content.cjs`, then run `node tools/build-stats100c.cjs` to refresh their checked-in HTML and index summaries. The command preserves each page’s existing R example. Hosting still serves plain static files with no build step. Shared module interactions live in `teaching/assets/stats100c.js`; the core lesson uses `least-squares.js`. Run `node tools/test-stats100c.cjs` (requires Rscript for independent probability references), `Rscript tools/test-stats100c.R`, and `node tools/test-least-squares.cjs` to verify the calculations.

## Music visualizer

`music.html` uses a MiniMeters-style player (`assets/meters.js`, `assets/meters.css`, `assets/meters-worklet.js`) with a waveform overview, spectrum analyzer, stereometer, peak/LUFS meter, spectrogram and oscilloscope.

To add a track, run this from the site folder (needs ffmpeg and numpy):

```
python3 tools/prepare_track.py ~/Music/my-track.wav my-track
```

It writes `assets/audio/my-track.mp3` and `assets/audio/my-track.peaks.json`. Then add a player anywhere on a page that loads `meters.css` and `meters.js`:

```html
<div class="meters" data-src="assets/audio/my-track.mp3" data-peaks="assets/audio/my-track.peaks.json"
     data-title="Track title" data-artist="Artist"></div>
```

Audio has to be hosted on this site: browsers don't let a page analyze SoundCloud or Mixcloud audio. GitHub rejects files over 100 MB, which is roughly 40 minutes at 320 kbps, so encode long mixes at a lower bitrate or host them elsewhere.

To test locally, serve the folder instead of opening the file directly: `python3 -m http.server`, then visit http://localhost:8000/music.html. (Python's server can't seek within a track; GitHub Pages can.)
