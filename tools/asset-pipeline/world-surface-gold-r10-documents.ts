import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function createGoldR10ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R10.candidateId,
    status: "isolated-source-only-authoring-candidate",
    sourceOnly: true,
    mechanicalSourceOnlyPassed: false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    aaaCertified: false,
    replacesAsArchitecture: "world.surface.gold-gravel.tile-a.revision-4 source evidence only",
    material: {
      id: GOLD_R10.materialId,
      functionalName: "gold gravel",
      nonColorIdentity: [
        "sparse mixed-scale rounded gravel",
        "short disconnected fine-fleck troughs",
        "shallow interrupted alluvial striations"
      ],
      forbiddenRead: [
        "coin, treasure, crosshair, resource node, or ore-vein outline",
        "road, path, continuous channel, or large crack composition",
        "grid, repeated constellation, directional light, or emissive sparkle",
        "source-input crescent rhythm or repeated diagonal wave bundle"
      ],
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: GOLD_R10.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${GOLD_R10.materialId}.bed`,
      master: "masters/world.surface.gold-gravel.bed.r10.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap",
      role: "quiet world-anchored sediment plus low-amplitude toroidal rounded gravel"
    },
    microtiles: {
      idPattern: `${GOLD_R10.materialId}.microtile.case-00..15`,
      masterSheet: "masters/world.surface.gold-gravel.microtiles.r10.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract: "R7 oriented case authority with Gold-specific exact edge pixels and mirrored inward continuation",
      identityEnergyPlacement: "internal radial gravel, disconnected flecks, short striations, and mirrored cross-seam half-pebbles"
    },
    selection: {
      generationVersion: WORLD_SURFACE_R7.generationVersion,
      authority: "unchanged seed + generationVersion + integer world vertex coordinates",
      negativeCoordinateRule: "Euclidean modulo and mathematical integer cells",
      forbiddenInputs: ["Math.random", "wall clock", "camera or viewport", "frame rate", "load order"]
    },
    mandatoryRawPearson: {
      decodedSignal: "8-bit grayscale converted from final lossless RGB composite",
      offsetsPixels: [56, 112, 224],
      axes: ["x", "y"],
      fullPixelSamplingForAllSixWindows: true,
      limitExclusive: GOLD_R10.correlationLimitExclusive,
      transformedMetricsCannotSubstitute: true,
      cannotOverrideVisualSourceCompositionFailure: true
    },
    frozenBoundaries: {
      oldGoldR4BytesAndHashesChanged: false,
      neutralR9BytesAndHashesChanged: false,
      forestR7BytesAndHashesChanged: false,
      caseHashChanged: false,
      runtimeOrDefaultAssetsChanged: false
    }
  };
}

export function createGoldR10SourceLineage(analysis: GoldR10SourceAnalysis) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R10.candidateId,
    inputRoot: "../r10-inputs/gold-gravel-r10",
    sourceManifest: "../r10-inputs/gold-gravel-r10/source-manifest.json",
    promptRecord: "../r10-inputs/gold-gravel-r10/generation-prompts.md",
    licenseRecord: "assets/licenses/generated/world-surface-gold-gravel-r10-inputs.md",
    inputs: analysis.descriptors.map((descriptor) => ({
      id: descriptor.id,
      relative: descriptor.relative,
      sha256: descriptor.sha256,
      dimensions: [descriptor.width, descriptor.height]
    })),
    extractionContract: analysis.extractionContract,
    directPixelReuse: false,
    directCropOrResize: false,
    oldGoldOrNeutralOrForestPixelsUsed: false,
    runtimeImportAllowed: false
  };
}

export function createGoldR10Readme(): string {
  return `# Gold Gravel R10 generated-input reconstruction candidate

Status: **isolated source-only authoring candidate; independent visual-first review required**.

R10 reads three frozen original authoring plates from \`../../r10-inputs/gold-gravel-r10\`,
removes a fitted lighting plane for measurement, extracts scalar morphology and frequency
descriptors, then reconstructs new seeded analytic gravel forms. No source coordinate or source
patch is copied, cropped, resized, stamped, packed, or made available to Runtime.

The accepted sparkle-trough input still has a memorable C/crescent rhythm and the accepted
alluvial input still has repeated diagonal wave bundles. Those placements never enter output
rasterization. An independent reviewer must nevertheless check identity, microtile-only, and all
six native mosaics specifically for either rhythm. Numeric and Pearson gates cannot close that
visual risk.

The six-window contact sheet keeps each sampled view at a native 448 × 448 px crop. In each pair,
color is immediately followed by grayscale; rows follow the six-window metrics order. Review this
sheet before opening the reports so color cannot conceal a grid or weak gravel silhouette.

## Reproduce

~~~bash
npm run asset:world-surface:gold-r10
npx vitest run tools/asset-pipeline/tests/world-surface-gold-r10.test.ts
~~~

This directory is not stable source, atlas input, or Runtime content. Promotion, atlas, Runtime,
and AAA remain false until independent visual-first and all later gates pass.
`;
}

export function createGoldR10Provenance(analysis: GoldR10SourceAnalysis): string {
  const lines = analysis.descriptors.map(
    (entry) => `- ${entry.id}: \`${entry.sha256}\` (${entry.width} × ${entry.height} RGB PNG)`
  );
  return `# Gold Gravel R10 provenance

- Candidate: ${GOLD_R10.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex inside the Fluxloom repository
- Authoring inputs: OpenAI built-in image generation, prompts in the frozen R10 input directory
- License: assets/licenses/generated/world-surface-gold-gravel-r10-inputs.md

${lines.join("\n")}

Only fitted-plane, ring-energy, gradient-quantile, palette, and scalar morphology descriptors
leave the input decoder. Output rasters are rebuilt from seeded analytic noise, radial pebbles,
disconnected flecks, and short multi-angle striations. There is no crop, resize, coordinate
mapping, patch transfer, old Gold Tile-A pixel, Neutral/Forest pixel, external game asset, or
upstream screenshot input.
`;
}

export function createGoldR10AuthorQa(automatedPassed: boolean, rawMaximum: number): string {
  return `# Gold Gravel R10 author QA

Decision: **${automatedPassed ? "AUTHOR MECHANICAL GATES PASSED; INDEPENDENT SOURCE-ONLY DECISION PENDING" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first: **required and not performed by this author**  
Promotion/atlas/runtime/AAA: **false / false / false / false**

## Mechanical result

- Maximum absolute raw decoded 8-bit grayscale Pearson correlation: \`${rawMaximum.toFixed(6)}\`
  with strict limit \`< ${GOLD_R10.correlationLimitExclusive}\`.
- All six final composites use full-pixel origin sampling at x/y 56, 112, and 224 px.
- The disclosed isotropic neighbor residual is diagnostic only and cannot replace raw pixels.
- Input hashes, source dimensions, output PNG readback, legal edges/corners, negative-coordinate
  overlap, case distribution, seams, edge energy, reproducibility, and ledger are mandatory.

## Author visual rework evidence — not an independent result

The native six-window contact places every 448 × 448 color crop directly beside its grayscale
twin. After replacing side-specific edge decoration with mirrored axis-shared continuation and
strengthening rounded grayscale gravel, the author could not trace a 56 px quilt in the final
composite crops. Gold has a \`14.1364\` luminance P05–P95 span and \`6.390465\` sampled gradient mean,
versus frozen Neutral R9 \`7.9278\` and \`2.997055\`; these measurements support review but do not
override it.

The isolated microtile-only image and the ×14 high-gain edge diagnostic still expose the case
family's construction. This is disclosed, not dismissed: an independent reviewer must decide
whether any lattice remains perceptible in the final color/grayscale composites.

## Visual risk disclosure and locked questions

The accepted sparkle-trough source contains a high-memory C/crescent rhythm. The accepted
alluvial source contains repeated diagonal wave bundles. R10 transfers no source raster,
coordinate, curve, or placement, but that implementation fact and the raw Pearson result cannot
prove the final visuals are clean.

An uninvolved reviewer must inspect native color and grayscale mosaics, material identity, and
microtile-only evidence before reading metrics, then lock answers to:

1. Does the surface read as gravel through rounded particles, fragmented troughs, and shallow
   alluvial texture rather than gold hue alone?
2. Can any 56 px quilt, repeated constellation, road, resource-node silhouette, C/crescent
   rhythm, or diagonal wave bundle be traced across cells?

Any visual reproduction is a failure even when raw Pearson is below the numeric limit. This
author package deliberately does not contain an independent source-only PASS.
`;
}
