# Fluxloom asset-pipeline tools

The repository-wide visual inventory is intentionally owned by
`tools/visual-qa/generate-full-asset-audit.ts`, not this production directory.
It reads source/generated/runtime image families without changing them and
writes the neutral full asset wall under `artifacts/visual-qa/`.

This directory owns deterministic transforms from approved source masters to
generated candidate or runtime files. Tools must read an explicit export spec,
write through a temporary directory, record source/output hashes, and replace a
generated set atomically.

`build-machine-candidate-set.ts` owns the shared orchestration.
`build-machine-candidate.ts` and `build-extractor-turntable-candidate.ts` are
small source-set entrypoints. Spec loading/validation, keyed browser rendering,
contact-sheet rendering, and atomic generated-set writing live in separate
responsibility modules. Together they normalize an explicit machine sheet and
emit individual PNG candidates, dimensions, anchors, source bounds, hashes, a
`0.5× / 1× / 1.8×` contact sheet, and a checker/light/dark alpha-edge sheet.

`prepare-keyed-machine-source.ts` reconstructs foreground color for
magenta-antialiased edge pixels before applying output alpha. A source set may
explicitly retain only its largest connected foreground component to remove
detached generation artifacts; the rule is opt-in and never edits the source
master. Contact sheets place each frame by its declared runtime anchor, so
direction-specific ground alignment is visible before runtime integration.
The same run also emits a deterministic `512 × 512` single-texture atlas with
four-pixel frame padding and explicit frame rectangles. Its outputs remain
candidates until runtime state, direction, accessibility, performance, and
blind-test gates pass.

`build-world-surface-transition-masks.ts` authors the original shared
world-surface coverage-mask family from a deterministic analytic field. It
emits 16 clockwise marching-squares cases × four interior-only variants as
`224 × 224 @4x` linear-grayscale masters, `@1x / @2x` QA previews, contact and
seam sheets, topology/edge reports, and hashes. The command is:

```bash
node --import tsx tools/asset-pipeline/build-world-surface-transition-masks.ts
```

This mask slice intentionally does not emit a runtime atlas or modify
simulation, content, or presentation code. Its generated previews retain
`runtimeApproved: false` until material-composite and browser gates pass.

`build-world-surface-edge-warp.ts` evaluates the revised pair of world-space
periodic analytic fields and writes `896 × 896 @4x` linear-grayscale masters,
`@1x / @2x` 3×3 tiling views, frequency-bin evidence, and real-material
continuous-region composites. It does not emit an atlas or change runtime
code:

```bash
node --import tsx tools/asset-pipeline/build-world-surface-edge-warp.ts
```

The Forest and Neutral R7 source-only builders author the approved quiet-bed
plus 16-case corner-consistent microtile families and their mechanical QA
evidence:

```bash
npm run asset:world-surface:forest-r7
npm run asset:world-surface:neutral-r7
npm run asset:world-surface:neutral-r8
```

Both commands fail closed before installation when any mandatory metric,
independent PNG decode/readback, frozen hash oracle, or complete-ledger check
fails. The frozen regression surface is 10 Forest PNGs, six Forest semantic
case maps, and the two Neutral master PNGs. PNG validation independently checks
CRC/chunk structure, explicit sRGB, RGB/no-alpha metadata, opaque decoded
pixels, dimensions, and decoded-pixel equality with the authored RGB buffer.

R7 output uses a **rollback-safe exclusive install** shared by both builders:
one sibling lease serializes managed build/QA access, each run writes a unique
sibling staging directory, the previous candidate is moved to a unique backup,
the staged set is installed, and the complete ledger plus every PNG is verified
again before the backup is removed. A failure before that commit boundary
restores the verified last-good set. This is not a lock-free atomic reader
contract: managed readers must reject an active lease, and independent visual
QA starts only after the build has finished and released it. These outputs stay
source-only; `promotionApproved`, `runtimeApproved`, and `aaaCertified` remain
false.

Neutral R8 is an isolated correction candidate. It reuses the unchanged R7
case, edge-contract, mosaic, PNG-validation, and rollback-safe writer paths but
has separate authoring, reports, tests, output directory, and frozen oracle. It
does not overwrite either R7 candidate or authorize promotion, Runtime, atlas,
or AAA status.

`build-ui-shell-atlas.ts` is the U2 export path for the independently approved
15-asset desktop shell source set. It fails closed unless the V4 U1 gate, source
hashes, SVG dimensions, and pinned Chromium `149.0.7827.55` all match. Chromium
renders every SVG at its declared `@4x` master size before the pipeline creates
`@1x / @2x` rasters, explicitly zeros RGB below fully transparent alpha, and
encodes straight-alpha PNGs with an sRGB chunk. A code-point-sorted shelf packer
uses no rotation and applies separate `4 / 8 px` padding and extrusion.

The generated atlas directory and its external manifest are installed as one
rollback-capable transaction. Both remain `runtimeApproved: false` until the U3
static matrix and U4 in-game gates pass:

```bash
npm run asset:ui-shell:build
npm run asset:ui-shell:validate
```

`asset:ui-shell:contact-sheet` performs the independent U3 evidence build from
the packed `@1x / @2x` atlas, never from loose SVGs. It rerenders the approved
SVGs only as a parity oracle, requires every atlas crop to match that oracle,
reconstructs all nine-slice targets on three backgrounds, measures fixed
corners, alpha, safe-area contrast, tile seams, budgets, and effective raster
scales, and writes a fail-closed review bundle under
`artifacts/visual-qa/r-ui-shell-atlas-u3-20260802/`:

```bash
npm run asset:ui-shell:contact-sheet
```

The command intentionally stops at `awaiting-independent-visual-review`.
`test:ui-shell:visual` remains the U4 live-game contract; neither command lets
U2 claim a later gate.
