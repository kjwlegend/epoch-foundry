# World-surface Tile-B deterministic prototype tool

This tool slice generates a same-material Tile-B prototype from an approved
Tile-A without modifying the source master. It is an asset-production helper,
not runtime, simulation, or content code.

## Pipeline

1. Validate Tile-A as `8-bit`, `sRGB`, RGB/RGBA, and fully opaque using
   ImageMagick.
2. Hash the explicit seed into a stable positive G'MIC seed.
3. Run G'MIC `syntexturize_matchpatch`, then `periodize`, with one OpenMP/G'MIC
   thread, C locale, and an isolated temporary HOME.
4. G'MIC `periodize` produces a doubled image, so crop its exact central
   source-sized region before decoding.
5. Blend the synthesized center into Tile-A using a deterministic scalar
   weight array. The edge-lock band has weight zero and the central region has
   weight one.
6. Encode a deterministic `8-bit sRGB RGB` PNG and fail if any corresponding
   Tile-A/Tile-B edge channel differs.

The blend mask is **not a PNG** and has no alpha channel. Do not refactor this
into a naïve ImageMagick three-image composite: a `graya` mask can be read via
its fully opaque alpha and silently ignore grayscale coverage. If a future
pipeline materializes a mask image, it must explicitly use `-alpha off` before
composition and retain the exact-edge tests.

The prototype currently pins G'MIC `4.0.3` and ImageMagick `7.1.2-29` and
fails before synthesis when either version drifts. A version change requires a
deliberate contract update plus same-seed hash and visual QA renewal.

## Commands

Synthetic fixture verification:

```bash
npx vitest run tools/asset-pipeline/tests/world-surface-tile-b.test.ts
```

Isolated stable-iron prototype and 4×4 A/B sheet:

```bash
node --import tsx tools/asset-pipeline/prototype-world-surface-tile-b.ts
```

The prototype writes only to
`artifacts/visual-qa/r-world-surface-tile-b-prototype-20260802/` and records the
exact normalized command plus detected G'MIC/ImageMagick versions. Outputs are
`runtimeApproved: false` and must never be copied into formal material source
without the full material, seam, scale, accessibility, and blind-test gates.

The current iron prototype is a tool exercise, not a successful art candidate:
its A/B distinction is too weak at 1x and the diagonal shale signature still
repeats at the original tile period. Center MAE and exact corresponding edges
are necessary technical gates, not evidence that Tile-B meaningfully breaks
repetition. If match-patch cannot clear that visual gate, author Tile-B from a
separate original texture and apply only the deterministic edge-compatibility
stage.

## Independently authored candidate entrypoint

`applyWorldSurfaceTileBEdgeCompatibility()` accepts a stable Tile-A edge source
and an independently authored, same-size Tile-B center. It reuses the exact
scalar-array, no-alpha blend and fail-closed corresponding-edge assertions, but
does not call G'MIC synthesis or change the original generator's fixture
contract. The output must use a third path; neither input can be overwritten.

The isolated iron-shale B1 pilot uses this entrypoint and has additional
luminance-percentile, local-gradient, frequency-energy, blend-band, identity,
and wrapped-seam gates:

```bash
node --import tsx tools/asset-pipeline/review-world-surface-iron-shale-b1.ts
```

Its source and QA evidence remain under
`materials/qa-source/b1-candidates/iron-shale/` with
`runtimeApproved: false`. This pilot does not authorize runtime or stable asset
integration.

Copper-clay and coal-silt use the same fail-closed method through generic,
material-configured entrypoints. Each retains exactly one independent built-in
image-generation source and remains isolated from stable assets:

```bash
node --import tsx tools/asset-pipeline/prepare-world-surface-material-b1.ts copper-clay
node --import tsx tools/asset-pipeline/review-world-surface-material-b1.ts copper-clay
node --import tsx tools/asset-pipeline/prepare-world-surface-material-b1.ts coal-silt
node --import tsx tools/asset-pipeline/review-world-surface-material-b1.ts coal-silt
```

The preparation step records normalization, G'MIC periodization, computed RGB
moment transforms, independent-period frequency balance, tool versions, and
stage hashes. Review records luminance percentiles, gradients, four frequency
bands, coarse identity correlation, wrapped P95 seams, one-pixel exact edges,
blend bands, B-only 3×3, and A/B 4×4 evidence. Passing these gates does not
promote a candidate to stable or runtime use.
