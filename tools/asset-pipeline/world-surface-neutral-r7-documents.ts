import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { NEUTRAL_R7 } from "./world-surface-neutral-r7-config";

export function createNeutralR7ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R7.candidateId,
    status: "isolated-source-only-prototype",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    material: {
      id: NEUTRAL_R7.materialId,
      functionalName: "neutral loam",
      nonColorIdentity: ["low-density soil granules", "short moss traces", "quiet compressed layers"],
      forbiddenRead: ["resource granules", "road", "grid", "directional light"],
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: NEUTRAL_R7.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${NEUTRAL_R7.materialId}.bed`,
      master: "masters/world.surface.neutral-loam.bed.r7.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap"
    },
    microtiles: {
      idPattern: `${NEUTRAL_R7.materialId}.microtile.case-00..15`,
      masterSheet: "masters/world.surface.neutral-loam.microtiles.r7.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract: "horizontal west-to-east and vertical north-to-south; pixels depend only on material, endpoint pair, and along-edge coordinate"
    },
    selection: {
      generationVersion: WORLD_SURFACE_R7.generationVersion,
      authority: "seed + generationVersion + integer world vertex coordinates",
      negativeCoordinateRule: "Euclidean modulo and mathematical integer cells",
      forbiddenInputs: ["Math.random", "wall clock", "camera or viewport", "frame rate", "load order"]
    },
    evidence: {
      fullMosaicCellSize: [64, 64],
      resolutions: ["@1x"],
      seeds: NEUTRAL_R7.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
      windows: ["origin", "negative", "far"],
      diagnostics: ["bed-only", "microtile-only", "composite", "grayscale", "edge", "case-frequency", "adjacent-window-overlap", "material-identity"]
    },
    nonGoals: [
      "stable-source promotion",
      "generated atlas or runtime output",
      "transition-mask integration",
      "simulation, content, persistence, gameplay, or UI changes",
      "independent visual-first, runtime, or AAA approval"
    ]
  };
}

export function createNeutralR7Readme(): string {
  return `# Neutral Loam R7 corner-consistent prototype

Status: **isolated source-only prototype; independent visual-first review required**.

This original candidate contains one quiet 112 × 112 material bed and sixteen
56 × 56 corner-consistent microtiles. Shared seeded world vertices select cases;
the 224 px case sheet is an authoring container, not a repeated world tile.

## Contents

- masters/: deterministic 448 × 448 bed and 896 × 896 sixteen-case sheet at @4x;
- logical/: 112 px bed and 56 px frames at @1x;
- qa/mosaics/: two seeds across origin, negative, and far 64 × 64 windows;
- qa/: bed-only, microtile-only, grayscale, edge, frequency, overlap, and identity evidence;
- reports, provenance, export contract, author QA, and complete hash ledgers.

## Reproduce

~~~bash
npm run asset:world-surface:neutral-r7
npx vitest run tools/asset-pipeline/tests/world-surface-neutral-r7.test.ts
~~~

## Boundary

This QA-source directory is neither stable source nor generated Runtime content.
It must not be imported or packed. Author review cannot replace an independent
reviewer who sees mosaics before diagnostics. Promotion, Runtime, and AAA flags
remain false.
`;
}

export function createNeutralR7Provenance(): string {
  return `# Neutral Loam R7 provenance

- Candidate: ${NEUTRAL_R7.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex, inside the Fluxloom repository
- Tool: repository TypeScript deterministic procedural authoring
- License: license.internal-world-surface-v1
- External raster, game asset, image-generation, and old Neutral B1-B4 pixel inputs: **0**
- Forest expressive pixel inputs: **0**

The bed is authored from new seeded periodic fields and quiet bounded grain.
Each case uses a fresh Neutral-specific soil field, low-density rounded granules,
short moss marks, and shallow compressed-layer dashes. Boundary pixels are
generated solely from Neutral material constants, the oriented endpoint pair,
and along-edge coordinates; vertex corners depend only on the matching bit.

No upstream source, screenshot, online asset, concept raster, Forest pixel, or
failed Neutral candidate pixel was read by the generator. Forest R7 contributes
only the already-approved deterministic corner/PNG/mosaic/QA architecture. This
source evidence remains unreleasable until independent visual-first and all later
material, atlas, transition, Runtime, accessibility, performance, and retain gates.
`;
}

export function createNeutralR7AuthorQa(automatedPassed: boolean): string {
  return `# Neutral Loam R7 author QA

Decision: **${automatedPassed ? "AUTHOR SOURCE QA PASS" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first review: **required and not performed by this author**  
Promotion/runtime/AAA: **false / false / false**

## Author visual observations

- The six 64 × 64 composites did not expose an obvious 56/112/224 px grid or
  repeated full-sheet composition in the author's intended-scale inspection.
- Sparse soil crumbs, short muted moss marks, and shallow compressed dashes read
  as quiet loam without a road, resource deposit, directional light, or long line.
- At distant and grayscale views the identity is deliberately subtle and can read
  as generic ground; this is an unresolved limitation for independent review.
- The isolated microtile-only sheet can make case-local compressed dashes easier
  to learn than in the fixed-weight composite. That diagnostic risk is disclosed,
  not hidden by the composite.
- Sixteen fixed interiors can still create learnable fragments during long play.
  Frequency and autocorrelation alarms cannot close that visual risk.

## Mechanical boundary

The reports cover deterministic bytes, 64 legal horizontal and vertical pairs at
both scales, matching corner signatures, opaque sRGB PNG, Euclidean negative
sampling, two-seed case coverage, periodic alarms, and exact overlap. A mechanical
pass is not an independent visual retain decision. Any reviewer-located grid,
constellation, low-detail frame, resource-like crumb cluster, road, or weak identity
fails this source regardless of numbers. Runtime use and promotion remain forbidden.
`;
}
