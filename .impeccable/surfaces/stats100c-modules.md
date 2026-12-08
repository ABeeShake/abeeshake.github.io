# Stats 100C module revision

Mode: Read. Scope: both five-module instructor paths, their indexes, and shared-core terminology.

## Direction contract

THESIS: Each module develops a mathematical argument from a concrete example. Every term is introduced locally or linked to an earlier prerequisite. Use standard vector and matrix terminology.

OWN-WORLD: Extend the approved shared lesson and incumbent study-guide typography, paper/night surfaces, indigo fits, and madder residuals. Keep reading stationary; controls change explanatory diagrams and computations on demand.

STORY: Shared core precedes either path. Christou: scalar weights → residual covariance/inference → matrix notation/quadratic forms → omitted-variable bias → restrictions/GLS. Leong: linear algebra → MVN/covariance → projection/MLE → BLUE/inference → nested tests. Each page includes prerequisites, local notation, worked example, a static diagram, a targeted widget, and two substantial multipart practice questions with hints and worked reasoning.

FIRST VIEWPORT: Course navigation, descriptive title, learning question, explicit prerequisites, and lesson anchors. The first substantive explanation begins directly below. No decorative banners in the reading surface.

FORM: Code-led extension of the user-approved shared lesson. seed: none (pinned): “each lesson is either self-contained or uses only content that has been introduced already” and “either use standard mathematical language ... or define the terminology.”

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Preserve DESIGN.md. No raster assets are added. Retain existing instrument capabilities, relocating a duplicate or premature instrument where its prerequisites are taught. Correct inaccurate claims as part of the instructional revision.

## Dependency map

| Path | Module | Earlier prerequisites |
|---|---|---|
| Christou | 1: scalar weights | Shared core; basic probability |
| Christou | 2: covariance and inference | Christou 1; sampling distributions defined locally |
| Christou | 3: matrices and quadratic forms | Christou 1–2; matrix operations defined locally |
| Christou | 4: omitted variables | Christou 3, with earlier moment calculations |
| Christou | 5: restrictions and GLS | Christou 3–4; Lagrange method from 1 |
| Leong | 1: linear algebra | Shared core; matrix operations defined locally |
| Leong | 2: covariance and MVN | Leong 1; basic probability |
| Leong | 3: projection and MLE | Leong 1–2 |
| Leong | 4: BLUE and inference | Leong 1–3 |
| Leong | 5: nested tests | Leong 3–4, which inherit 1–2 |

Both shared-core branch links now start at Module 1. The shared lesson defines vectors, matrix multiplication through prediction vectors, and the meaning of a square-matrix inverse before its redundancy proof; it does not use the OLS inverse coefficient formula or an undefined H identity.

## Validation evidence

The authoring command `node tools/build-stats100c.cjs` is idempotent across all ten modules and both indexes. Checked-in HTML is served directly, without a deployment build or external math renderer.

`node tools/test-stats100c.cjs`, `Rscript tools/test-stats100c.R`, and `node tools/test-least-squares.cjs` pass. R independently supplies 80 F-tail references and five t quantiles, verifies the worked matrix and variance calculations, and executes all ten retained R examples.

Browser verification passes each module's slider endpoints, presets, keyboard operation, correct/incorrect answer feedback, native disclosures, copy controls, retained simulations, links, prerequisite order, static fallback, and dark theme. Layout bounds pass at widths 320, 390, 768, 1024, and 1440. The shipped first-viewport checker passes desktop/mobile for all ten modules and the shared core. Evidence is under `.impeccable/review/stats100c-modules/`; `browser-results.json` records the interaction checks.

The final one-time detector run reports zero primary findings and five advisory font-size findings against the top-level ramp; the module sizes follow the incumbent study-guide system. DESIGN.md and its tokens are preserved.

## Independent finish review

The initial full review requested four correction groups: local multiplier derivation in Leong 5, missing covariance/determinant definitions, moment-accurate wording and positive noise variance in Leong 4, and scheduling metadata below index-card descriptions. All were applied in one correction batch. The final verdict pass is **ship**, scoring all four groups **resolved**, with no regressions from that batch observed. This final verdict scores the listed fixes; it is not a new unrestricted full review. The report is `.impeccable/review/stats100c-modules/finish-review.md`. All 45 required desktop/mobile captures were refreshed, with five native-size fix crops inspected directly. No second detector ran. No shipping rasters were added, and the incumbent DESIGN.md remains unchanged.
