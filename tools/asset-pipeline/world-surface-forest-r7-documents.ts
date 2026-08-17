import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";

export function createForestR7ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.r7-corner-family",
    status: "isolated-source-only-prototype",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    material: {
      id: WORLD_SURFACE_R7.materialId,
      functionalName: "forest rootmat",
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: WORLD_SURFACE_R7.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${WORLD_SURFACE_R7.materialId}.bed`,
      master: "masters/world.surface.forest-rootmat.bed.r7.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap"
    },
    microtiles: {
      idPattern: `${WORLD_SURFACE_R7.materialId}.microtile.case-00..15`,
      masterSheet:
        "masters/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract:
        "horizontal west-to-east and vertical north-to-south; pixels depend only on material, endpoint pair, and along-edge coordinate"
    },
    selection: {
      generationVersion: WORLD_SURFACE_R7.generationVersion,
      authority: "seed + generationVersion + integer world vertex coordinates",
      negativeCoordinateRule: "Euclidean modulo and mathematical integer cells",
      forbiddenInputs: [
        "Math.random",
        "wall clock",
        "camera or viewport",
        "frame rate",
        "load order"
      ]
    },
    evidence: {
      fullMosaicCellSize: [64, 64],
      resolutions: ["@1x"],
      seeds: ["0x4f524553", "0x524f4f54"],
      windows: ["origin", "negative", "far"],
      diagnostics: [
        "bed-only",
        "microtile-only",
        "composite",
        "grayscale",
        "edge",
        "case-frequency",
        "adjacent-window-overlap"
      ]
    },
    nonGoals: [
      "stable-source promotion",
      "generated atlas or runtime output",
      "transition-mask integration",
      "simulation, content, persistence, gameplay, or UI changes",
      "runtime or AAA approval"
    ]
  };
}

export function createForestR7Readme(): string {
  return `# Forest Rootmat R7 corner-consistent prototype

Status: **isolated source-only prototype; independent visual-first review required**.

This candidate replaces the failed single-period R4-R6 method with one quiet
112 × 112 material bed and sixteen 56 × 56 corner-consistent microtiles. The
case sequence comes from shared seeded world vertices, so the world does not
repeat one complete 224 px composition. It does not reuse, crop, resample, or
derive pixels from any R4-R6 candidate.

## Contents

- \`masters/\`: original deterministic 448 × 448 bed and 896 × 896 sixteen-case
  master sheet at @4x;
- \`logical/\`: deterministic @1x bed and case sheet used by source QA;
- \`qa/mosaics/\`: two seeds across origin, negative, and far 64 × 64 windows;
- \`qa/\`: bed-only, microtile-only, grayscale, edge, case-frequency, identity,
  and exact adjacent-window overlap evidence;
- \`metrics-report.json\`: mechanical gates and visual-risk alarms;
- \`processing-report.json\`: fixed inputs, version, method, and reproducibility;
- \`export-spec.json\`, \`provenance.md\`, \`AUTHOR-QA.md\`, and hash ledgers.

## Reproduce

\`\`\`bash
npm run asset:world-surface:forest-r7
npx vitest run tools/asset-pipeline/tests/world-surface-forest-r7.test.ts
\`\`\`

## Boundary

This directory is not stable or generated runtime content. It must not be
imported by the Web app or packed into an atlas. Author QA cannot replace an
independent reviewer who sees the intended-scale mosaics before diagnostics.
\`promotionApproved\`, \`runtimeApproved\`, and \`aaaCertified\` remain false.
`;
}

export function createForestR7Provenance(): string {
  return `# Forest Rootmat R7 provenance

- Candidate: \`world.surface.forest-rootmat.r7-corner-family\`
- Creation date: 2026-08-02
- Operator: OpenAI Codex, working inside the Fluxloom repository
- Tool: repository TypeScript procedural authoring under
  \`tools/asset-pipeline/world-surface-*r7*.ts\`
- License: \`license.internal-world-surface-v1\`
- External raster inputs: **0**
- Game or asset-pack inputs: **0**
- Image-generation calls: **0**
- R4/R5/R6 raster inputs or pixel crops: **0**

The bed is built from seeded periodic value fields and quiet deterministic
grain. Each microtile is authored from a fresh case-local material field plus
short procedural root fibers. Shared boundary blocks are generated from only
the oriented endpoint bit pair and edge coordinate; corner blocks use only the
corresponding vertex bit. The final QA mosaics sample the bed in world pixels
with Euclidean modulo and choose cases from shared integer world vertices.

No shapez source, screenshots, commercial-game art, online sprite sheet,
concept raster, or failed Fluxloom terrain pixel was read by this generator.
The output is original project-local source evidence. It remains unsuitable
for release until independent visual-first, remaining material families,
atlas, transition, runtime, accessibility, performance, and blind retain gates
all pass.
`;
}

export function createForestR7AuthorQa(metrics: Record<string, unknown>): string {
  const automatedPassed = metrics.automatedPassed === true;
  return `# Forest Rootmat R7 author QA

Decision: **${automatedPassed ? "AUTHOR SOURCE QA PASS" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first review: **required and not performed by this author**  
Promotion/runtime/AAA: **false / false / false**

## Visual-first observations

- The six 64 × 64 composites do not expose an obvious 56/112/224 px square
  grid at the overview scale used by the author.
- Short root/fiber fragments give a forest-floor read at intended 1× crops
  without forming one long cross-cell root, road, resource symbol, or baked
  light direction.
- The material is intentionally dark and quiet. Root identity becomes subtle
  at a reduced overview and may still be too weak beside other future terrain
  families; this remains a visual limitation for independent review.
- Sixteen fixed interiors can still create learnable repeated fragments over a
  long session even when their seeded arrangement is non-periodic. Numeric
  autocorrelation and frequency checks cannot close that risk.

## Mechanical result

The report verifies deterministic generation, every legal horizontal and
vertical case pair, corner signatures, opaque sRGB source, Euclidean negative
sampling, multi-seed case coverage, and exact adjacent-window overlap. A
mechanical pass is not a visual retain decision.

## Fail-closed boundary

If an independent reviewer can locate a grid, repeated constellation, root
network, low-detail frame, case checker, or weak grayscale identity, this
candidate fails regardless of the automated report. No file in this directory
may be promoted or loaded by Runtime on the strength of this author document.
`;
}
