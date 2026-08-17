import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";

export function createNeutralR8ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R8.candidateId,
    status: "isolated-source-only-correction-candidate",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    correctionOf: "world.surface.neutral-loam.r7-corner-family",
    material: {
      id: NEUTRAL_R8.materialId,
      functionalName: "neutral loam",
      nonColorIdentity: [
        "low-contrast non-orthogonal soil aggregates",
        "quiet compacted break faces",
        "localized particle-size clusters"
      ],
      forbiddenRead: [
        "resource granules",
        "moss or vegetation",
        "road or constant-width crack",
        "grid or directional light"
      ],
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: NEUTRAL_R8.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${NEUTRAL_R8.materialId}.bed`,
      master: "masters/world.surface.neutral-loam.bed.r8.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap",
      role: "quiet base color and micro-grain only"
    },
    microtiles: {
      idPattern: `${NEUTRAL_R8.materialId}.microtile.case-00..15`,
      masterSheet: "masters/world.surface.neutral-loam.microtiles.r8.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract: "unchanged R7 contract: horizontal west-to-east and vertical north-to-south; pixels depend only on material, endpoint pair, and along-edge coordinate",
      identityEnergyPlacement: "irregular internal clusters; compatibility edges carry no frame or road motif"
    },
    selection: {
      generationVersion: WORLD_SURFACE_R7.generationVersion,
      authority: "unchanged seed + generationVersion + integer world vertex coordinates",
      negativeCoordinateRule: "Euclidean modulo and mathematical integer cells",
      forbiddenInputs: ["Math.random", "wall clock", "camera or viewport", "frame rate", "load order"]
    },
    evidence: {
      fullMosaicCellSize: [64, 64],
      resolutions: ["@1x"],
      seeds: NEUTRAL_R8.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
      windows: ["origin", "negative", "far"],
      diagnostics: [
        "bed-only",
        "microtile-only",
        "composite",
        "grayscale",
        "edge",
        "case-frequency",
        "adjacent-window-overlap",
        "material-identity"
      ]
    },
    frozenR7Boundary: {
      forestBytesAndHashesChanged: false,
      neutralBytesAndHashesChanged: false,
      caseHashChanged: false,
      sharedEdgeContractChanged: false,
      mechanicalThresholdsChanged: false
    },
    nonGoals: [
      "R7 evidence replacement",
      "stable-source promotion",
      "generated atlas or runtime output",
      "transition-mask integration",
      "other material authoring",
      "independent visual-first, Runtime, or AAA approval"
    ]
  };
}

export function createNeutralR8Readme(): string {
  return `# Neutral Loam R8 corner-consistent correction candidate

Status: **isolated source-only candidate; independent visual-first review required**.

R8 preserves the R7 case selection and compatibility contracts while rebuilding
only Neutral authoring. The bed stays quiet. Sixteen 56 px microtiles move loam
identity into low-contrast irregular internal soil aggregates, compacted break
faces, and localized particle-size clusters. The fixed linear microtile weight is
lower than R7 to reduce cell quilting.

## Contents

- masters/: deterministic 448 px bed and 896 px sixteen-case sheet at @4x;
- logical/: 112 px bed and 56 px frames at @1x;
- qa/mosaics/: two seeds across origin, negative, and far 64 × 64 windows;
- qa/: bed-only, microtile-only, grayscale, edge, case-frequency, overlap, and identity evidence;
- reports, provenance, export contract, author QA, independent R8 oracle, and complete hash ledgers.

## Reproduce

~~~bash
npm run asset:world-surface:neutral-r8
npx vitest run tools/asset-pipeline/tests/world-surface-neutral-r8.test.ts
~~~

## Boundary

This directory is not stable source or Runtime content and must not be imported
or packed. Author inspection cannot stand in for an independent reviewer who
sees the imagery before metrics. Promotion, Runtime, and AAA remain false.
`;
}

export function createNeutralR8Provenance(): string {
  return `# Neutral Loam R8 provenance

- Candidate: ${NEUTRAL_R8.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex, inside the Fluxloom repository
- Tool: repository TypeScript deterministic procedural authoring
- License: license.internal-world-surface-v1
- External raster, game asset, image-generation, and prior Neutral pixel inputs: **0**
- Forest expressive pixel inputs: **0**

The quiet bed uses newly seeded periodic fields. Each case is rebuilt from new
Neutral-specific analytic fields, overlapping irregular compacted facets, and
localized multi-scale soil aggregates. All identity marks are generated inside
the compatibility band; oriented boundary pixels depend only on the Neutral R8
material constants, endpoint pair, and along-edge coordinate.

No upstream source, screenshot, online asset, concept raster, Forest pixel, or
R7 Neutral pixel was read by the generator. R7 contributes only the already
accepted deterministic corner/case, linear blend, PNG, mosaic, QA, and
rollback-safe writer architecture. This candidate remains unreleasable pending
independent visual-first and every later material, atlas, transition, Runtime,
accessibility, performance, and retain gate.
`;
}

export function createNeutralR8AuthorQa(automatedPassed: boolean): string {
  return `# Neutral Loam R8 author QA

Decision: **${automatedPassed ? "AUTHOR SOURCE QA PASS WITH DISCLOSED LIMITATIONS" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first review: **required and not performed by this author**  
Promotion/runtime/AAA: **false / false / false**

## Author visual observations

- Color and grayscale contact sheets retain subdued, clustered soil crumbs and
  broad irregular compacted faces; the read no longer depends on olive/green hue.
- The six native @1x composites remain quiet and do not show a stable 56 px
  horizontal or vertical quilt in the author's whole-image and detail checks.
- No long constant-width fissure, road junction, moss trace, isolated resource
  deposit, or bright high-frequency gravel was observed.
- The microtile-only diagnostic necessarily exposes the strongest authored
  structure and a reviewer may still learn individual 16-case fragments during
  long observation. That remains an independent-review risk.
- At far viewing size, the low contrast intentionally collapses toward a generic
  warm-gray ground; how much loam identity survives there is a known limitation.

## Mechanical boundary

Reports cover deterministic bytes, all legal H/V/corner joins at both scales,
opaque sRGB PNG readback, six-window case coverage, negative-coordinate overlap,
seams, edge energy, and strict sub-0.24 autocorrelation. These numbers cannot
establish grayscale identity or approve this source. Any independently observed
grid, road, vegetation, resource read, or generic-noise identity keeps the
candidate from SOURCE_ONLY_PASS.
`;
}
