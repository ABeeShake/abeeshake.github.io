# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Academic researchers, collaborators, search committees, and UCLA Statistics students visiting Abhishek Devarajan's personal website to explore both ongoing time-series research (with interactive explainers) and interactive teaching study guides.

## Product Purpose

Present Abhishek Devarajan's PhD research in sequential learning and anytime-valid uncertainty quantification alongside his UCLA Statistics teaching portfolio in an immersive, cohesive web experience that balances both pillars equally.

## Positioning

A statistician's personal site centered around live, interactive time-series explanations—scale-free hedging over delayed CGM forecasts (HBML) and stopping-time-valid prediction intervals (Anytime UQ)—paired with 11 professor-specific interactive UCLA Statistics study guides.

## Operating Context

Static HTML/CSS/JS site with zero build step (GitHub-Pages compatible). Interactive research labs use HTML5 Canvas/SVG and custom JavaScript (`assets/hbml-lab.js`, `assets/hbml-methods.js`, `assets/uq-core.js`, `assets/uq-lab.js`, `assets/uq-methods.js`), and deep course modules live under `teaching/`.

## Capabilities and Constraints

- Redesign scope covers top-level pages (`index.html`, `research.html`, `teaching.html`) and research explainer pages (`research/hbml.html`, `research/anytime-uq.html`). Stats 100C now has an approved shared least-squares core and revised five-module Christou and Leong paths. Preserve the remaining courses and the existing instrument capabilities; place each simulation where its concepts have been introduced.
- Keep `Projects` and `Music` hidden/commented out across all navigation bars on redesigned pages.
- Keep existing `CV (PDF)` (`assets/cv.pdf`) and `Google Scholar` (`https://scholar.google.com/citations?user=[id]`) links in place on `index.html`, alongside Email and GitHub.
- Do not publish empirical results or unverified performance claims for unpublished working papers (`HedgeProject` and `UQProject`); focus on objectives, methods, analysis frameworks, and interactive explainers.
- User-requested governing metaphor: incoming stream of time-series data, inspired by interactive hover reveals (`InlineHoverReveals`, `LookbookHoverEffects`), fluid/ink shaders (`Codrops-Ink-Shader`), and scroll-driven drift/stream motion (`a-drift`, CodePen streaming/shader motifs).

## Brand Commitments

- Name: **Abhishek Devarajan** (`Abhishek`, PhD Candidate in Statistics at UCLA).
- Confirmed portrait asset: `assets/photo.jpg`.
- Existing research explainers and interactive teaching guides must remain fully functional and linked.
- Motion preference: **subtle movement throughout**. Keep reading text stationary; use slow stream motion and responsive navigation/hover previews, with pause and reduced-motion support.
- Streams must function as wayfinding: connect the homepage navigation to all related content links. Concept explanations must refer to the actual research widgets and provide direct destinations, rather than generic mathematical plots.
- Stream form: broad, translucent, changing-width ribbons weave through the page interior behind text. A thin darker center line becomes more active when its topic is highlighted, guiding attention toward the associated content. Avoid straight margin rails and branching connectors.

## Evidence on Hand

- `assets/photo.jpg` (portrait photograph)
- `research/hbml.html`, `assets/hbml-lab.js`, `assets/hbml-methods.js` (live CGM hedging simulator, scale-invariance explorer, Clarke error-grid explorer)
- `research/anytime-uq.html`, `assets/uq-core.js`, `assets/uq-lab.js`, `assets/uq-methods.js` (stopping-time coverage simulator, Vysochanskij–Petunin & truncated-moment explorer)
- `teaching.html` & 11 professor-specific study guides (`teaching/stats10-cha`, `stats10-wang`, `stats10-almohalwas`, `stats13`, `stats100c-leong`, `stats100c-christou`, `stats101a`, `stats101c`, `stats102a`, `stats102b`, `stats102c`)
- Pending user-supplied files/IDs: `assets/cv.pdf` (not yet present on disk) and Google Scholar `[id]`.

## Product Principles

1. **Balance research and teaching equally:** Both interactive research explainers and professor-specific study guides sit at equal hierarchy from the opening flow.
2. **Demonstrate mechanisms live, never invent results:** Let live sequential algorithms and interactive visual instruments explain the mathematics without fabricating empirical paper numbers.
3. **Preserve every working instrument:** All existing interactive simulations (`hbml-*`, `uq-*`, and deep `teaching/` labs) keep full functionality and clean wayfinding.
4. **Honest static architecture:** Zero-build static HTML/CSS/JS, accessible keyboard/focus states, responsive across desktop and mobile, and progressive enhancement for WebGL/shader and scroll-motion layers (`prefers-reduced-motion` respected).
5. **Teach a connected argument:** Introduce concrete examples before matrix notation. Use shared Stats 100C foundations before the Christou and Leong branches, assuming basic probability and minimal linear algebra. Practice consists of larger thematic questions with manageable subparts, strategy hints, worked reasoning, and a synthesis. Widgets and diagrams reuse the lesson's actual examples.
6. **Respect prerequisite order and standard notation:** Each lesson is self-contained or explicitly links only to earlier prerequisites. Define terminology and symbols before using them in questions or explanations. Prefer standard terms such as response vector, vector of fitted values, coefficient vector, and column space; derive the OLS inverse formula before applying it. Count p as the total number of design columns, including the intercept, throughout the revised modules.
