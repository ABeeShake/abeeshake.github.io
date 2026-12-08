# Stats 100C shared core

Mode: Read, with small exploration controls. Route: `teaching/stats100c-core/least-squares.html`.

## Approved content

User approved a shared core followed by Christou/Leong branches, for students comfortable with basic probability and minimal linear algebra. Each topic follows a concrete question, example, diagram, prediction prompt, exploration, explanation, and practice. The three larger questions develop the mean as least-squares fit, gains from a slope, and unique fits with nonunique coefficients. Subparts build an argument, rather than a collection of unrelated drills. Each has hints, worked reasoning, and synthesis.

## Direction contract

THESIS: Least squares is a closest allowed prediction. Reuse the same small data lists in prose, geometry, controls, and practice.

OWN-WORLD: Preserve Color Chord Counterpoint: paper/night surfaces, Jost headings, Source Sans 3 reading text, indigo fits and madder residuals. Generous reading measure and native disclosures.

STORY: Start with a common prediction, add a slope, then duplicate a predictor. Introduce matrix names only after the list operations are concrete; continue to the existing instructor modules.

FIRST VIEWPORT: Simple course navigation, a large descriptive heading and short audience statement, followed by lesson anchors. The first learning section starts directly below. The signature interaction moves a candidate fit and updates its residuals and error together; no continuous reading motion.

FORM: Long-form lesson with three embedded instruments and three substantial practice questions. seed: none (pinned): “Shared core, then Christou/Leong branches”; “larger overall questions ... parts that break that question into manageable steps.” Code-led extension of the existing study-guide world.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

No shipping raster assets are added. Preserve the incumbent DESIGN.md; this is a content and interaction extension, not a replacement system.

## Follow-on terminology revision

The user requested standard mathematical language and explicit prerequisites after the pilot. Use response vector, coefficient vector, and vector of fitted values. Define ordered entries and the column-vector convention at the start. The introductory repeated-fitting note uses the concrete example rather than an undefined H identity. Define a square-matrix inverse before the redundant-predictor proof; derive the OLS coefficient formula only in the instructor matrix modules. The final branch links lead to each path's first module, so the reader can follow the stated prerequisite order.

## Verification and finish

Final independent full-review disposition: **ship**, no material fixes. Reviewed the complete lesson, five viewport widths (320, 390, 768, 1024, 1440), mobile instruments, expanded solutions, dark mode, and static no-JavaScript content. The incumbent fonts, paper/night surfaces, indigo fits, madder residuals, and reading hierarchy match the existing study-guide world; DESIGN.md is preserved. The review found the mathematical arguments sound and terminology introduced through concrete list operations.

`node tools/test-least-squares.cjs` passes the example values and general mathematical invariants. The supplied R example was executed successfully. Browser verification passes controls, keyboard interaction, both numerical checkers, local destinations, static disclosures, and responsive layout with no lesson page errors or local asset failures. The first-viewport checks pass desktop/mobile. One detector run reported zero primary findings and 20 type-size advisories against the top-level design ramp; the lesson uses the incumbent study-guide's reading/control sizes.
