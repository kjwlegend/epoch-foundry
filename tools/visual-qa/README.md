# Fluxloom visual QA tools

This directory owns deterministic, production-build visual evidence.

It may:

- build six approved scenario saves through public simulation/content types;
- build explicitly selected diagnostic scenes without changing the six-scene
  core matrix;
- install those saves into an isolated browser context;
- capture fixed viewport, DPR, zoom, locale, and reduced-motion variants;
- generate source-blind, randomized A/B packages and score templates;
- salt anonymous content filenames per round/evaluator/pair/side so a returning
  evaluator cannot identify an earlier capture by its old filename;
- aggregate locked scores after the private mapping is sealed.

It must not:

- change simulation rules to make a screenshot;
- commit external benchmark images;
- hide real HUD, failures, or performance problems;
- place gameplay authority in test-only browser state;
- expose the private A/B mapping to evaluators before scores are locked.

The dedicated visual-QA Agent uses
[`visual-agent-brief.md`](visual-agent-brief.md). Scores freeze before the
private mapping is opened.

Generated evidence belongs under `artifacts/visual-qa/`, which is ignored.
Use a neutral opaque round ID (for example `r-7f3d9c2a`) for any directory
shown to evaluators; descriptive internal labels belong only in private notes.

Commands:

```bash
npm run visual:qa:capture
npm run visual:qa:pairs -- --a <capture-dir> --b <capture-dir> --round <id>
npm run visual:qa:aggregate -- --round-dir <blind-round-dir>
```

The commercial-game visual rebuild has three truth-capture commands. Always
use a new lowercase opaque round ID after the recorded baseline; publication
fails closed rather than overwriting an earlier evidence pack.

```bash
FLUXLOOM_DEFAULT_RUNTIME_TRUTH_ROUND=r-<opaque-id> \
  npm run visual:qa:default-runtime-truth

FLUXLOOM_BELT_MOTION_ROUND=r-<opaque-id> \
  npm run visual:qa:belt-motion-baseline

FLUXLOOM_SHAPEZ_REFERENCE_ROUND=r-<opaque-id> \
  npm run visual:qa:shapez-official-reference
```

`default-runtime-truth` uses a fresh `/` route with no fixture or state
injection. It separates default-visible DOM/canvas evidence from loader-ready
dataset observations; neither one proves that every reachable candidate is
drawn.

`belt-motion-baseline` loads the deterministic belt-topology save through the
ordinary default route, then records normal, public pause, hold and resume
windows. Its full-frame pixel changes prove temporal change only. They do not
prove that the belt surface animated; a candidate still needs an empty-track
ROI and independent video review.

`shapez-official-reference` is an external clean-room, public-UI-only raw
capture. It records the deployed bundle revision but never reads the bundle
body, upstream source, internal globals or save state. If any visible-language,
loading, interaction, scene, motion or revision gate cannot be confirmed, it
publishes a private blocked manifest and no reference media. Raw output remains
in ignored `artifacts/visual-qa/` and is not automatically eligible for an
anonymous comparison.

The external blind-packet preflight declares all six scenes in separate static
and motion tracks. It validates PNG/WebM type, `1440x900`, normalized
`10 s / 30 FPS` motion, scene contracts and a predeclared pixel-leak review.
Missing slots remain explicit and fail closed. Use an opaque round ID and an
explicit seed; when even one pair becomes eligible, also provide a private
32-byte-or-longer `FLUXLOOM_CLEAN_ROOM_PACKET_KEY`. The key is never serialized.

```bash
FLUXLOOM_SHAPEZ_BLIND_ROUND=r-<opaque-hex> \
FLUXLOOM_SHAPEZ_BLIND_SEED=<locked-private-seed> \
  npm run visual:qa:shapez-blind-packet

npm run visual:qa:shapez-blind-packet:verify -- \
  artifacts/visual-qa/r-<opaque-hex>
```

Every packet creates at least three isolated evaluator directories, each with
separate static/motion manifests and pristine raw-response slots. A blocked
packet contains no anonymous source media and must not be scored. Private
eligibility, source mapping, leak report and the complete hash ledger remain
outside evaluator directories.

The fullscreen shell A/B source capture uses one production build, the same
deterministic `factory` fixture, and matching pause/catalog/settings filenames
at 1440×900 and 1920×1080:

```bash
FLUXLOOM_UI_SHELL_AB_ROUND=r-<opaque-id> \
FLUXLOOM_UI_SHELL_AB_GATE_DECISION=artifacts/visual-qa/<gate-round>/decision.json \
  npm run visual:qa:ui-shell-ab
npm run visual:qa:ui-shell-ab:verify -- \
  --first artifacts/visual-qa/r-<opaque-id> \
  --second artifacts/visual-qa/r-<repeat-id>
```

R6 catalog evidence uses a separate seven-scene profile. It compares the
explicit QA-only R5 atlas-v2 fixture with R6 atlas-v2; it never substitutes
CSS-v0 or the retained R4.2 category-only captures for missing same-scene
sources:

```bash
FLUXLOOM_UI_SHELL_R6_CATALOG_ROUND=r-<opaque-id> \
FLUXLOOM_UI_SHELL_R6_CATALOG_GATE_DECISION=artifacts/visual-qa/<r6-gate>/decision.json \
  npm run visual:qa:ui-shell-r6-catalog-ab
npm run visual:qa:ui-shell-r6-catalog-ab:verify -- \
  --first artifacts/visual-qa/r-<opaque-id> \
  --second artifacts/visual-qa/r-<repeat-id>
```

R6.1 may reuse a previously authenticated R5 baseline instead of recapturing
legacy rounded-button antialiasing in a new Chromium context:

```bash
FLUXLOOM_UI_SHELL_R6_CATALOG_ROUND=r-<opaque-id> \
FLUXLOOM_UI_SHELL_R6_CATALOG_GATE_DECISION=artifacts/visual-qa/<r61-gate>/decision.json \
FLUXLOOM_UI_SHELL_R6_CATALOG_IMMUTABLE_BASELINE_ROUND=<verified-r6-source-round> \
  npm run visual:qa:ui-shell-r6-catalog-ab
```

The immutable-baseline option accepts one round ID under
`artifacts/visual-qa/`. It fails closed unless the source manifest declares the
QA-only R5 atlas-v2 role and all seven canonical paths, dimensions and hashes
match both the manifest and its hash ledger. The source bytes are copied
without raster processing; only the candidate receives four fresh context
captures. The new manifest records the source round, manifest and ledger
hashes, per-file verification and `recapturedThisRound: false`. Without this
environment variable, the command preserves the original two-sided live
capture behavior.

The profile captures four 1440×900 group views, one real third-level entry,
and 960×540 CSS / DPR2 category top/end states. Every scene requires four
exact context hashes and two full rounds require all fourteen source hashes to
match. Use blind variant `fullscreen-catalog-seven-scene-v1`; verify anonymous
packages with `--pairs 7`. Odd pair counts are balanced within one left-side
placement, and source meanings remain private.

Do not pass a diagnostic or failed-gate source directory to
`visual:qa:pairs`. Generate evaluator templates only after the runtime gate
passes; the capture command validates and hashes that gate decision before it
marks a source directory eligible. Keep the resulting private mapping outside
every evaluator directory. Each anonymous pair retains the independent A/B
PNGs and adds a neutral `pair-XX-side-by-side.png` composite for first-pass
comparison; source meanings are private-only metadata.

The infinite-world raster seam oracle is a separate fail-closed production
Chromium gate. It captures the same five-cell world rectangle from adjacent
camera windows and from an `A -> B -> A` round trip at the origin, at negative
`100,000`, and at positive `100,000` cells for zoom `0.5 / 1 / 1.8`:

```bash
npm run build
FLUXLOOM_INFINITE_WORLD_ROUND=r-<opaque-id> \
  npx tsx tools/visual-qa/capture-infinite-world-seams.ts
```

The command fixes `1920x1080`, DPR 1, a five-cell integer-pixel pan, and a
two-pixel crop gutter. It checks the exact `data-camera-cell-x/y` and
`data-world-zoom` contract, the derived camera transform, the real paused
marker, frozen fixture tick, and zero page/console errors. The manifest records
the post-pan save serialization as a diagnostic observation, but only the
authoritative tick participates in this raster gate. Chromium decodes every
PNG and requires exact RGBA equality; mismatch diffs and a fail manifest remain under
`artifacts/visual-qa/<round>/`. The manifest explicitly does not claim semantic
primitive equality, resource-authority coverage, vertical/diagonal seams, or
pan performance.

Machine candidate captures use explicit environment gates:

```bash
FLUXLOOM_MACHINE_ART=candidate-v0 npm run visual:qa:capture
FLUXLOOM_MACHINE_ART=candidate-v0 \
  FLUXLOOM_EXTRACTOR_ART=turntable-v2 \
  npm run visual:qa:capture
```

The four-direction extractor atlas is lazy-loaded only for the second form.

The extractor cardinal diagnostic keeps north/east/south/west machines in one
camera and captures the normal zoom/accessibility variants:

```bash
FLUXLOOM_VISUAL_ROUND=round-extractor-v2-cardinals \
  FLUXLOOM_MACHINE_ART=candidate-v0 \
  FLUXLOOM_EXTRACTOR_ART=turntable-v2 \
  npm run visual:qa:extractor-cardinals
```

`FLUXLOOM_VISUAL_SCENES` may contain a comma-separated subset of registered
core or diagnostic scene IDs. Without it, capture remains the original six
approved scenes.

The runtime-state diagnostic uses the same legal resource seed and a real
inspection focus:

```bash
FLUXLOOM_VISUAL_SCENES=extractor-states \
  FLUXLOOM_VISUAL_ROUND=round-extractor-states-v2 \
  FLUXLOOM_MACHINE_ART=candidate-v0 \
  FLUXLOOM_EXTRACTOR_ART=turntable-v2 \
  npx tsx tools/visual-qa/capture-matrix.ts
```

The recovery capture builds disconnected and blocked before/after frames from
two real simulation timelines. It records the placement action, ticks, domain
events, save hashes, screenshot hashes, and UI metadata:

```bash
FLUXLOOM_VISUAL_ROUND=round-extractor-recovery-v2 \
  FLUXLOOM_MACHINE_ART=candidate-v0 \
  FLUXLOOM_EXTRACTOR_ART=turntable-v2 \
  npm run visual:qa:extractor-recovery
```

Do not replace the timeline builder with hand-authored operating states. The
before and after saves must come from the same `Simulation` instance.

The extractor release-candidate accessibility gate captures the accepted
18-image production matrix. It fixes Chromium at `1440x900`, DPR 2,
reduced-motion, candidate machine art, and extractor turntable v2. Color-vision
profiles use Chromium CDP `Emulation.setEmulatedVisionDeficiency`; the sixth
profile uses `prefers-contrast: more`.

```bash
npm run build
FLUXLOOM_VISUAL_ROUND=r-<opaque-id> \
  npx tsx tools/visual-qa/capture-accessibility-matrix.ts
```

The tool publishes only after all captures pass `assertRequestedArtLoaded`.
Its manifest records the production entrypoint hash, browser, tick, viewport,
DPR, zoom, emulation profile, requested/actual art modes, and screenshot
SHA-256. Three labeled contact sheets are generated for independent review.

The interactive placement-preview gate captures the accepted nine states at
world zoom 1 and 0.5 under default, achromatopsia, and increased-contrast
profiles. It asserts the DOM preview attributes (or the locked tool control)
immediately before and after every screenshot, rejects browser errors and save
mutation, and publishes a manifest, `SHA256SUMS.txt`, and one six-card contact
sheet per state:

```bash
npm run visual:qa:placement-preview
```

The inspection-locator active-state gate uses the blocked extractor B cell and
invalid-input processor A cell. It clicks the real diagnostic slot, fixes world
zoom at `0.5`, and captures desktop/mobile across the four accessibility
profiles. It remains a separate release gate so the 16 explicit-interaction
captures do not silently inflate the 192-image passive diagnostic matrix:

```bash
FLUXLOOM_VISUAL_ROUND=r-<opaque-id> \
  npm run visual:qa:inspection-locator
```
