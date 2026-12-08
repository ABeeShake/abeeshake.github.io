---
name: Abhishek Devarajan — Color Chord Counterpoint
description: Sunlit courtyard paper and architectural hairlines animated by three translucent silk time-series channels—Indigo, Madder, and Saffron.
colors:
  indigo: "#2B2F7F"
  indigo-soft: "rgba(43, 47, 127, 0.10)"
  madder: "#9E2B54"
  madder-raw: "#B23A65"
  madder-soft: "rgba(178, 58, 101, 0.11)"
  saffron: "#8A5C00"
  saffron-raw: "#F2B31A"
  saffron-soft: "rgba(242, 179, 26, 0.18)"
  chord-im: "#6A3D8F"
  chord-ms: "#8A4A28"
  courtyard-paper: "#FAF9F6"
  courtyard-band: "#F3F1EC"
  surface-panel: "#FFFFFF"
  deep-ink: "#151822"
  slate-soft: "#43485C"
  graphite-muted: "#5A5F73"
  hairline: "#D8D4CA"
  hairline-strong: "#B8B2A4"
  dark-ground: "#0F121B"
  dark-band: "#161A26"
  dark-panel: "#191E2D"
  dark-ink: "#F2F0EA"
  dark-soft: "#C2C6D6"
  dark-muted: "#989EB3"
  dark-line: "#2C3246"
  dark-line-strong: "#434B66"
  dark-indigo: "#8D94FF"
  dark-madder: "#EB769F"
  dark-madder-raw: "#D95784"
  dark-saffron: "#F5C443"
  dark-chord-im: "#B48CE8"
  dark-chord-ms: "#E28E62"
typography:
  display:
    fontFamily: '"Jost", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(34px, 4.8vw, 58px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: '"Jost", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(23px, 2.8vw, 32px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  title:
    fontFamily: '"Jost", "Helvetica Neue", Arial, sans-serif'
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  body:
    fontFamily: '"Source Sans 3", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  label:
    fontFamily: '"Jost", "Helvetica Neue", Arial, sans-serif'
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.1em"
  mono:
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  none: "0px"
  sm: "4px"
  pill: "999px"
  full: "50%"
spacing:
  xs: "6px"
  sm: "12px"
  md: "18px"
  lg: "24px"
  xl: "44px"
  container-max: "1180px"
  gutter: "max(4vw, 20px)"
components:
  site-header:
    backgroundColor: "{colors.courtyard-paper}"
    textColor: "{colors.deep-ink}"
    height: "64px"
    padding: "0 20px"
  canopy-stage:
    backgroundColor: "{colors.courtyard-band}"
    height: "185px"
    width: "100%"
  chord-btn:
    backgroundColor: "transparent"
    textColor: "{colors.slate-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
  chord-btn-active:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.courtyard-paper}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.courtyard-paper}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  inline-term:
    backgroundColor: "transparent"
    textColor: "{colors.deep-ink}"
    padding: "0px"
  hover-trace-popover:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.slate-soft}"
    rounded: "{rounded.none}"
    padding: "12px 14px"
    width: "268px"
  stream-lane:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.none}"
    padding: "22px 24px"
  stream-entry:
    backgroundColor: "transparent"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.none}"
    padding: "14px 0"
  card:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.deep-ink}"
    rounded: "{rounded.none}"
    padding: "20px 22px"
  tag:
    backgroundColor: "{colors.indigo-soft}"
    textColor: "{colors.indigo}"
    typography: "{typography.mono}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
---

# Design System: Color Chord Counterpoint

## Overview

**Creative North Star: "The Sunlit Signal Stream"**

Color Chord Counterpoint treats an academic statistics website as a live, sunlit mathematical instrument rather than a static CV ledger. Three translucent silk-ink time-series channels—Indigo for Hedging-Based Machine Learning (HBML), Madder for Anytime-Valid Uncertainty Quantification, and Saffron for UCLA Statistics teaching—cross warm courtyard paper in real time via a full-width WebGL FBM shader (`assets/stream-shader.js`) that falls back seamlessly to 2D Canvas and pauses automatically under `prefers-reduced-motion`.

Structural surfaces remain crisp, flat, and architectural: sharp-cornered white panels (`0px` radius) sit over sunlit paper (`#FAF9F6`) and warm band tint (`#F3F1EC`), partitioned by `1px` structural hairlines and `2px`–`3px` chord-colored top rules. Rather than decorating with SaaS drop shadows or rounded card grids, depth comes from hairline framing, live shader velocity, left-to-right gradient wave wipes on ledger rows, and inline hover popovers that plot schematic synthetic waveforms on demand.

This system rejects fabricated empirical claims, unverified pre-publication results, and hidden navigation sprawl: every interactive widget explicitly demonstrates mechanisms on synthetic trajectories while keeping research explainers and all 11 professor-specific teaching guides at equal visual hierarchy on a zero-build static architecture.

**Key Characteristics:**
- **Three-Voice Counterpoint:** Indigo (`#2B2F7F`), Madder (`#9E2B54` / `#B23A65`), and Saffron (`#8A5C00` / `#F2B31A`) isolate or weave together across the canopy shader, inline prose underlines, entry wipes, and lane top-rules.
- **Architectural Hairline Containment:** Panels, stream lanes, cards, and portrait frames use crisp `0px` corners and `1px` borders instead of resting shadows.
- **Self-Hosted Editorial & Instrument Typography:** Geometric `Jost` display headings and tracked uppercase labels pair with humanist `Source Sans 3` prose and `JetBrains Mono` tabular timestamps.
- **Zero-Build Progressive Enhancement:** Pure static HTML/CSS/JS with automatic `prefers-color-scheme: dark` adaptation, 2D Canvas shader fallback, and `prefers-reduced-motion` safety.

## Colors

The palette pairs warm sunlit courtyard neutrals with three high-contrast, color-channel-coded silk voices and their computed subtractive overlap chords, adapting cleanly to midnight slate in dark mode.

### Primary
- **Indigo Silk** (`colors.indigo`, `--indigo` / `--accent`): Drives primary CTAs (`CV (PDF)`), active navigation and filter pills, HBML channel toggles, `h1`/`.hero-sub` accents, and the HBML stream lane top rule. Paired with translucent wash (`colors.indigo-soft`) for tags and wave wipes; lifts to `colors.dark-indigo` in dark mode.

### Secondary
- **Madder Rose** (`colors.madder` text/border, `colors.madder-raw` shader/underline/swatch): Represents Anytime-Valid Uncertainty Quantification across canopy channel toggles, inline term underlines, tag accents, hover link shifts, and the secondary stream lane/card top rule. Paired with `colors.madder-soft` and lifted to `colors.dark-madder` / `colors.dark-madder-raw` in dark mode.

### Tertiary
- **Saffron Ochre** (`colors.saffron` text-accessible, `colors.saffron-raw` shader/active pill/top-rule/underline): Represents UCLA Statistics teaching guides, active Saffron channel buttons (with dark ink `#151822` for contrast), selection highlights (`colors.saffron-soft`), and Saffron inline term hovers. Lifts to `colors.dark-saffron` in dark mode.
- **Counterpoint Overlap Chords** (`colors.chord-im`, `colors.chord-ms`): Computed blend accents (`#6A3D8F` Indigo–Madder, `#8A4A28` Madder–Saffron; `colors.dark-chord-im` / `colors.dark-chord-ms` in dark mode) marking where adjacent channels intersect.

### Neutral
- **Sunlit Courtyard Paper** (`colors.courtyard-paper`, `--bg`): Global page canvas (`#FAF9F6`, shifting to `colors.dark-ground` `#0F121B` in dark mode).
- **Warm Limestone Band** (`colors.courtyard-band`, `--band`): Canopy fallback background, inline `<code>` chip background, and alternating `.band-section` strips (`#F3F1EC`, shifting to `colors.dark-band`).
- **Crisp Surface Panel** (`colors.surface-panel`, `--panel`): Elevated reading surface for `.stream-lane`, `.card`, `.portrait-frame`, `.hover-trace-popover`, and secondary pill buttons (`#FFFFFF`, shifting to `colors.dark-panel`).
- **Deep Courtyard Ink & Text Hierarchy** (`colors.deep-ink`, `colors.slate-soft`, `colors.graphite-muted`): Primary ink (`#151822`) for headings and titles, slate secondary prose (`#43485C`) for ledes and descriptions, and graphite metadata (`#5A5F73`) for timestamps, breadcrumbs, and footers (inverting to `colors.dark-ink`, `colors.dark-soft`, `colors.dark-muted`).
- **Structural Hairlines** (`colors.hairline`, `colors.hairline-strong`): `1px` dividers (`#D8D4CA`) and emphasized frame/button strokes (`#B8B2A4`), inverting to `colors.dark-line` and `colors.dark-line-strong`.

### Named Rules
**The Channel-Voice Rule.** Never assign Indigo, Madder, or Saffron arbitrarily: Indigo belongs exclusively to HBML/computational threads, Madder to Anytime-Valid UQ/linear-model theory, and Saffron to UCLA teaching/introductory guides.

**The Text-Safe Contrast Rule.** Always use `colors.madder` (`#9E2B54`) and `colors.saffron` (`#8A5C00`) for text and border contrast on light paper; reserve `colors.madder-raw` (`#B23A65`) and `colors.saffron-raw` (`#F2B31A`) for shader beams, solid swatch dots, thick underlines (`2px`), top rules (`2px`–`3px`), and dark-inked active Saffron buttons.

## Typography

**Display Font:** `Jost` (self-hosted WOFF2, weights 300–700, fallback `"Helvetica Neue", Arial, sans-serif`)
**Body Font:** `Source Sans 3` (self-hosted WOFF2, weights 400–700, fallback system UI sans)
**Label/Mono Font:** `JetBrains Mono` (self-hosted WOFF2, weights 400–500, fallback `ui-monospace, SFMono-Regular, Menlo, monospace`)

**Character:** Geometric Futura-inspired `Jost` headings with tight negative tracking and wide-tracked uppercase labels establish an architectural instrument header, balanced by open, readable `Source Sans 3` analytical prose and tabular `JetBrains Mono` signal stamps.

### Hierarchy
- **Display** (`500`, `clamp(34px, 4.8vw, 58px)` desktop / `clamp(28px, 7.6vw, 36px)` mobile, `line-height: 1.08`, `letter-spacing: -0.025em`): Page `h1` hero titles only.
- **Headline** (`500`, `clamp(23px, 2.8vw, 32px)`, `line-height: 1.08`, `letter-spacing: -0.02em`): Major section headings (`h2`), tightened to `clamp(22px, 2.4vw, 27px)` inside `.lane-head`.
- **Title** (`600`, `20px`, `line-height: 1.08`, `letter-spacing: -0.01em`): Card and talk titles (`h3`), `.entry-title` (`18px`, `600`), and `.hero-sub` (`400`, `clamp(18px, 1.9vw, 22px)` in Indigo).
- **Body** (`400`, `17px`, `line-height: 1.65`, `max-width: 72ch`): Analytical body copy, with `.lede` set at `18px` (`1.52` line-height, `64ch` max) and `.entry-desc` / `.card p` at `15.5px`.
- **Label** (`500`–`600`, `11.5px`–`14px`, `line-height: 1`, `letter-spacing: 0.06em`–`0.16em`, `text-transform: uppercase`): Wordmark (`.site-name`, `18px`, `0.16em`), navigation links (`14px`, `0.1em`), canopy chord buttons (`11.5px`, `0.1em`), and action links (`.lane-link` `13px`, `.entry-go` `13px`, `.card .more` `14px`).
- **Mono** (`400`–`500`, `11px`–`14px`, `font-variant-numeric: tabular-nums`): Header `.stream-clock` (`12px`), `.entry-stamp` (`12.5px`), `.stream-meta` (`12px`), `.tag` (`12px`, `500`), `.htp-head` (`11px`), `.portrait-caption` (`11px`), and `.meta-line` (`14px`).

### Named Rules
**The Tabular Stamp Rule.** Every numeric clock, ledger stamp, date tag, and chart readout must use `JetBrains Mono` with `font-variant-numeric: tabular-nums` so streaming updates never cause horizontal layout jitter.

**The Tight Measure Rule.** Keep body paragraphs capped at `72ch` (`64ch` for `.lede`, `68ch` for `.entry-desc`) so analytical prose remains scannable beside wide interactive grids.

## Layout

Content lives inside a centered `.wrap` container (`max-width: 1180px`, horizontal gutter `max(4vw, 20px)`) anchored below a sticky `64px` single-row `.site-header` and a full-bleed `.canopy-stage` stream banner (`clamp(128px, 15.5vw, 185px)` on `index.html`; `.compact` `clamp(88px, 11vw, 128px)` on inner pages).

On `index.html`, `<main>` (`padding: clamp(16px, 2.5vw, 30px) 0 56px`) opens immediately into `.hero-grid` (`grid-template-columns: minmax(0, 1.45fr) 204px`, `gap: clamp(18px, 3vw, 44px)`), placing the identity, inline-hover lede, and four action pills beside the framed portrait (`190px × 206px`), followed by `.dual-lanes` (`grid-template-columns: 1fr 1fr`, `gap: 24px`, `margin-top: clamp(28px, 4vw, 44px)`), ensuring Research Explainers and UCLA Teaching Study Guides appear at equal hierarchy in the opening flow.

Inside `.stream-list` ledgers, each `.entry-inner` uses a three-column grid (`5.8em minmax(0, 1fr) auto`, `gap: 12px 18px`) aligning the monospace stamp, title/description, and uppercase action link. Course catalogs on `teaching.html` use a responsive auto-fit grid (`.cards`: `repeat(auto-fit, minmax(290px, 1fr))`, `gap: 18px`).

**Responsive Breakpoint (`max-width: 820px`):** Canopy height compresses (`76px` default, `64px` compact), `.stream-clock` and `.canopy-labels .stream-meta` hide, `.hero-grid` collapses to one column with `.portrait-frame` reordered to the top as a compact horizontal badge (`58px × 62px` photo), `.dual-lanes` stacks vertically (`1fr`), and `.entry-inner` collapses into a stacked row (`4px` gap). Interactive research labs collapse their split panes at `max-width: 820px` (`hbml-lab`), `760px` (`uq-lab`), and `720px` (`hb-clarke-grid`).

## Elevation & Depth

This system uses a **flat architectural layering model with tonal contrast and hairline borders**, reserving elevation shadows strictly for transient floating overlays (`hover-trace-popover` and interactive lab tooltips).

Surfaces establish hierarchy through background shifts (`courtyard-paper` → `courtyard-band` → crisp `surface-panel`), `1px` `hairline` borders, and `2px`–`3px` saturated chord top-rules rather than resting shadows. Interactive lift on `.stream-lane`, `.card`, and `.links a` relies on subtle micro-translation (`translateY(-1px)` or `translateY(-2px)` over `180ms`–`220ms` `cubic-bezier(0.19, 1, 0.22, 1)`) combined with border darkening (`--line` → `--line-strong`) or a full-width left-to-right gradient wash (`scaleX(0 → 1)` over `380ms`).

### Shadow Vocabulary
- **Floating Trace Popover** (`box-shadow: 0 14px 36px rgba(15, 18, 27, 0.14)`): Used exclusively on `.hover-trace-popover` (`z-index: 60`, `position: fixed`) when hovering or focusing an `.inline-term` button.
- **Sticky Header Blur** (`backdrop-filter: blur(8px)`, `background: color-mix(in srgb, var(--bg) 90%, transparent)`): Keeps `.site-header` (`z-index: 30`) translucent over scrolling streams without a drop shadow.
- **Interactive Lab Tooltips** (`box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12)`): Used on canvas hover readouts (`.hb-tip`, `.uq-tip`) inside research explainers.

### Named Rules
**The Flat-By-Default Rule.** Static containers—stream lanes, course cards, portrait frames, and lab panels—never carry resting `box-shadow`; depth is signaled by `1px` hairlines and chord-colored top rules.

## Shapes

Color Chord Counterpoint enforces a strict **two-register geometry**: sharp architectural rectangles (`0px` radius) for all spatial containers and data panes, contrasted against full pill capsules (`999px` radius) for interactive controls, status chips, and action links.

- **Architectural Containers (`0px`):** `.site-header`, `.canopy-stage`, `.portrait-frame`, `.stream-lane`, `.stream-entry`, `.card`, and `.hover-trace-popover` maintain crisp square corners (`border-radius: 0px`) and `1px` structural borders, with `.stream-lane` (`border-top: 3px solid`) and `.card` (`border-top: 2px solid`) carrying a heavier colored top edge.
- **Interactive Capsules (`999px`):** `.chord-btn`, `.links a`, `.filter-btn`, and `.tag` use full pill rounding (`border-radius: 999px`), while `.chord-btn .swatch` uses a `50%` circular dot (`8px × 8px`).
- **Lab Instrument Frame (`4px`):** Interactive simulator containers (`.hbml-lab`, `.hb-viz-card`, `.uq-field`, `.uq-panel`, `.hb-zone-badge`, inline `<code>`) use a subtle `4px` technical corner radius.

## Components

### Navigation (`.site-header`, `.site-nav`, `.stream-clock`)
Sticky single-row architectural header (`64px` min-height, `1px` bottom hairline, `blur(8px)` translucent background). Left wordmark `.site-name` uses `Jost` `500` uppercase (`18px`, `0.16em` tracking). Right `.site-nav` links (`14px` `Jost` `500`, `0.1em` tracking, `8px 13px` padding) underline on hover via `border-bottom: 2px solid var(--madder)` and mark the active route (`aria-current="page"`) in `--indigo` with a `2px` Indigo bottom border. Hidden legacy links (`Projects`, `Music`) remain commented out; `.stream-clock` appends a live tabular `STREAM t=XXXX` readout separated by a `1px` left hairline.

### Canopy Stage & Chord Controls (`.canopy-stage`, `.chord-btn`)
Full-bleed interactive WebGL Voronoi/FBM silk shader stage (`128px`–`185px` height on home, `88px`–`128px` compact on subpages, `76px` / `64px` mobile) framed by `1px` bottom hairlines and a control strip (`.canopy-labels`, `max-width: 1180px`, `padding: 7px max(4vw, 20px)`).
- **Shape & Default:** Pill toggles (`999px` radius, `padding: 6px 10px`, `1px solid var(--line)`, transparent fill, `11.5px` uppercase `Jost` `500`, `6px` gap with an `8px` circular `.swatch`).
- **Active (`aria-pressed="true"`):** Fills with solid `--ink` (`All Chords`) or its channel color (`--indigo`, `--madder`, `--saffron-raw` with `#151822` text on Saffron), while the `.swatch` inherits `currentColor` with a `1px` ring. Includes a paired `Pause stream` / `Resume stream` toggle (`[data-pause]`) that freezes `simTime` and updates the clock.

### Buttons & Action Pills (`.links a`, `.links a.primary`, `.filter-btn`)
Tactile pill links and filter controls (`border-radius: 999px`, `180ms` `--ease-stream` transition).
- **Primary (`.links a.primary`):** Solid `--indigo` fill (`#2B2F7F` light / `#8D94FF` dark) with inverted courtyard paper text (`#FAF9F6` / `#0F121B`), `padding: 8px 16px`, `15px` `Source Sans 3` `600`; brightens (`brightness(1.08)`) on hover.
- **Secondary (`.links a`):** `--panel` fill, `1px solid var(--line-strong)` border, `--ink` text, `padding: 8px 16px`; shifts to `--indigo-soft` fill, `--indigo` border, and `translateY(-1px)` on hover.
- **Filter Chips (`.filter-btn`):** `--panel` fill, `1px solid var(--line)` border, `padding: 7px 14px`, `13.5px` `Jost` `500`; `[aria-pressed="true"]` flips to solid `--indigo` fill with inverted text.
- **Focus State:** All links, buttons, and focusable controls share `outline: 2.5px solid var(--indigo); outline-offset: 3px` on `:focus-visible`.

### Inline Term & Hover Trace Popover (`.inline-term`, `.hover-trace-popover`)
Analytical prose phrases act as live keyboard- and pointer-accessible triggers (`button.inline-term[data-trace]`).
- **Trigger Style:** Inline button inheriting body font with `font-weight: 600` and a `2px` underline offset by `0.24em` coded to `data-voice` (`--madder-raw` default, `--indigo`, or `--saffron-raw`). Hover or `:focus-visible` washes the phrase in `--saffron-soft`.
- **Popover (`aside.hover-trace-popover`):** Fixed `268px` sharp-cornered `--panel` card (`1px solid var(--line-strong)`, `padding: 12px 14px`, `0 14px 36px rgba(15, 18, 27, 0.14)` shadow) containing a `11px` mono `.htp-head` (`SYNTHETIC TRACE` label), a `64px`-tall SVG dual-path waveform (`.htp-svg`), and a `13px` explanatory `.htp-note`. Animates via `opacity: 0 → 1` and `translateY(6px → 0)` over `160ms`–`180ms`, and dismisses on `Escape`, outside click, blur, or scroll.

### Stream Lanes & Signal Ledger Entries (`.stream-lane`, `.stream-entry`)
Dual-column opening highlights and sequential paper/course lists.
- **Stream Lane (`.stream-lane`):** Sharp-cornered (`0px`) `--panel` container (`padding: 22px 24px`, `1px solid var(--line)`) crowned with a `3px` voice-coded top border (`--indigo`, `--madder`, or `--saffron-raw`), lifting `translateY(-2px)` on hover with `--line-strong` outer border.
- **Stream Entry (`.stream-entry`):** `1px` top/bottom hairline row (`padding: 14px 0`) housing a `3`-column `.entry-inner` grid (`5.8em` mono `.entry-stamp`, title + `15.5px` description, uppercase `.entry-go`). Hover or `:focus-within` sweeps a `380ms` left-to-right translucent gradient wipe (`::before` `scaleX(0 → 1)`) matched to `data-voice` (`indigo-soft → madder-soft`, `madder-soft → saffron-soft`, or `saffron-soft → indigo-soft`).

### Cards & Tags (`.card`, `.tag`)
Course study-guide tiles on `teaching.html` (`grid-template-columns: repeat(auto-fit, minmax(290px, 1fr))`).
- **Card:** `--panel` surface, `0px` radius, `1px solid var(--line)` border, `2px` voice-coded top rule (`--indigo` default, `--madder`, or `--saffron-raw`), `padding: 20px 22px`, flex column with bottom-pinned uppercase `.more` link; hovers `translateY(-2px)` with `--line-strong`.
- **Tags (`.tag`):** `999px` mono pills (`12px`, `500`, `padding: 3px 10px`) tinted in `--indigo-soft`, `.tag.madder` (`--madder-soft`), or `.tag.saffron` (`--saffron-soft`) with `22%`–`35%` `color-mix` hairline borders.

## Do's and Don'ts

### Do:
- **Do** preserve voice-to-topic binding across every surface: Indigo (`#2B2F7F`) for HBML/computational stats, Madder (`#9E2B54` / `#B23A65`) for Anytime UQ/linear models, and Saffron (`#8A5C00` / `#F2B31A`) for UCLA teaching guides.
- **Do** keep architectural containers (`stream-lane`, `card`, `portrait-frame`, `hover-trace-popover`) at `0px` corner radius with `1px` hairlines and `2px`–`3px` top rules, reserving `999px` pill geometry strictly for buttons, tags, and filter/chord toggles.
- **Do** route all font families through the self-hosted `@font-face` WOFF2 stacks (`Jost`, `Source Sans 3`, `JetBrains Mono`) and format numeric stamps and stream readouts with `font-variant-numeric: tabular-nums`.
- **Do** label synthetic explanatory traces (`SYNTHETIC TRACE`) clearly and respect `prefers-reduced-motion: reduce` by pausing stream motion and collapsing CSS transitions to `0.01ms`.
- **Do** verify light and dark mode contrast via the `:root` custom properties so both `#FAF9F6` courtyard paper and `#0F121B` midnight ground stay legible.

### Don't:
- **Don't** add resting `box-shadow` to cards, lanes, or portrait frames; reserve shadows strictly for `hover-trace-popover` (`0 14px 36px rgba(15, 18, 27, 0.14)`) and canvas tooltips.
- **Don't** expose commented-out `Projects` or `Music` navigation links on top-level or research explainer pages.
- **Don't** use `saffron-raw` (`#F2B31A`) as body text on `#FAF9F6` paper or `#FAF9F6` text on a Saffron pill; pair `saffron-raw` backgrounds with `#151822` ink and use `saffron` (`#8A5C00`) for text on light ground.
- **Don't** publish empirical results or unverified performance numbers in `inline-term` popovers or working-paper summaries; explain algorithms and mechanisms instead.
- **Don't** introduce external CDNs, build-step CSS preprocessors, or Tailwind utility dependencies into the core pages.
