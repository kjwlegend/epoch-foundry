import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export function createNeutralR9ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R9.candidateId,
    status: "isolated-source-only-authoring-candidate",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    correctionOf: "world.surface.neutral-loam.r8-corner-family",
    material: {
      id: NEUTRAL_R9.materialId,
      functionalName: "neutral loam",
      nonColorIdentity: [
        "irregular multi-scale soil aggregates",
        "shallow compacted break faces",
        "fine grains and pore distribution"
      ],
      forbiddenRead: [
        "resource granules or ore",
        "moss, roots, or vegetation",
        "road, trench, or constant-width crack",
        "grid, repeated landmark, or directional light"
      ],
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: NEUTRAL_R9.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${NEUTRAL_R9.materialId}.bed`,
      master: "masters/world.surface.neutral-loam.bed.r9.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap",
      role: "quiet base color and fine sediment only"
    },
    microtiles: {
      idPattern: `${NEUTRAL_R9.materialId}.microtile.case-00..15`,
      masterSheet: "masters/world.surface.neutral-loam.microtiles.r9.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract: "unchanged R7 oriented shared-edge function",
      identityEnergyPlacement: "irregular internal reconstructed clusters"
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
      limitExclusive: NEUTRAL_R9.correlationLimitExclusive,
      transformedMetricsCannotSubstitute: true
    },
    frozenBoundaries: {
      r7BytesAndHashesChanged: false,
      r8BytesAndHashesChanged: false,
      caseHashChanged: false,
      sharedEdgeContractChanged: false,
      runtimeOrDefaultAssetsChanged: false
    }
  };
}

export function createNeutralR9SourceLineage(analysis: NeutralR9SourceAnalysis) {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R9.candidateId,
    inputRoot: "../r9-inputs/neutral-loam-r9",
    sourceManifest: "../r9-inputs/neutral-loam-r9/source-manifest.json",
    promptRecord: "../r9-inputs/neutral-loam-r9/generation-prompts.md",
    licenseRecord: "assets/licenses/generated/world-surface-neutral-loam-r9-inputs.md",
    inputs: analysis.descriptors.map((descriptor) => ({
      id: descriptor.id,
      relative: descriptor.relative,
      sha256: descriptor.sha256,
      dimensions: [descriptor.width, descriptor.height]
    })),
    extractionContract: analysis.extractionContract,
    directPixelReuse: false,
    directCropOrResize: false,
    runtimeImportAllowed: false
  };
}

export function createNeutralR9Readme(): string {
  return `# Neutral Loam R9 generated-input reconstruction candidate

Status: **isolated source-only authoring candidate; independent visual-first review required**.

R9 reads three frozen original authoring plates from \`../../r9-inputs/neutral-loam-r9\`,
removes a fitted lighting plane for measurement, extracts scalar morphology and frequency
descriptors, then reconstructs new seeded analytic loam forms. No source coordinate or source
patch is copied, cropped, resized, stamped, packed, or made available to Runtime.

The candidate preserves the R7 case hash, oriented shared-edge contract, integer-coordinate
authority, rollback-safe writer, and six-window evidence. Its raw periodicity gate decodes each
final lossless PNG to 8-bit grayscale and uses full-pixel Pearson samples at 56/112/224 px on
both axes. The separately reported high-pass diagnostic never replaces the raw result.

## Reproduce

~~~bash
npm run asset:world-surface:neutral-r9
npx vitest run tools/asset-pipeline/tests/world-surface-neutral-r9.test.ts
~~~

This directory is not stable source, atlas input, or Runtime content. Promotion, Runtime, and
AAA remain false until independent visual-first and all later gates pass.
`;
}

export function createNeutralR9Provenance(analysis: NeutralR9SourceAnalysis): string {
  const lines = analysis.descriptors.map(
    (entry) => `- ${entry.id}: \`${entry.sha256}\` (${entry.width} × ${entry.height} RGB PNG)`
  );
  return `# Neutral Loam R9 provenance

- Candidate: ${NEUTRAL_R9.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex inside the Fluxloom repository
- Authoring inputs: OpenAI built-in image generation, prompts in the frozen R9 input directory
- License: assets/licenses/generated/world-surface-neutral-loam-r9-inputs.md

${lines.join("\n")}

Only fitted-plane, ring-energy, gradient-quantile, palette, and scalar morphology descriptors
leave the input decoder. Output rasters are rebuilt from seeded analytic noise, irregular
facets, crumbs, and particles. There is no crop, resize, coordinate mapping, patch transfer,
external game asset, upstream screenshot, or R7/R8 expressive pixel input.
`;
}

export function createNeutralR9AuthorQa(automatedPassed: boolean, rawMaximum: number): string {
  return `# Neutral Loam R9 author QA

Decision: **${automatedPassed ? "AUTHOR MECHANICAL SOURCE-ONLY PASS" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first: **required and not performed by this author**  
Promotion/runtime/AAA: **false / false / false**

## Mechanical result

- Maximum absolute raw decoded 8-bit grayscale Pearson correlation: \`${rawMaximum.toFixed(6)}\`
  with strict limit \`< ${NEUTRAL_R9.correlationLimitExclusive}\`.
- All six final composites use full-pixel origin sampling at x/y 56, 112, and 224 px.
- The disclosed isotropic neighbor residual is diagnostic only and cannot replace raw pixels.
- Input hashes, source dimensions, output PNG readback, legal edges/corners, negative-coordinate
  overlap, case distribution, seams, edge energy, reproducibility, and ledger are mandatory.

## Visual risk disclosure

The authoring intent is recognizable loam through soil aggregates, shallow compacted faces, and
fine particle organization in both color and grayscale. An uninvolved reviewer must still decide
whether those forms survive native 1× without reading as stone, generic noise, a 56 px quilt,
repeated constellations, or road-like cracks. This author conclusion is not independent PASS.
`;
}
