import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { GOLD_R11 } from "./world-surface-gold-r11-config";
import { GOLD_R11_WINDOWS } from "./world-surface-gold-r11-report";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function createGoldR11ExportSpec() {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R11.candidateId,
    status: "isolated-source-only-authoring-candidate",
    sourceOnly: true,
    mechanicalSourceOnlyPassed: false,
    sourceOnlyPass: false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    reworks: "world.surface.gold-gravel.r10-corner-family independent FAIL/REWORK",
    material: {
      id: GOLD_R11.materialId,
      functionalName: "golden rounded gravel",
      nonColorIdentity: [
        "sparse large rounded gravel",
        "medium rounded gravel",
        "small infill stones",
        "pebble-local broken highlight and contact shadow"
      ],
      forbiddenRead: [
        "brown soil, mud, coin scatter, treasure, or resource-node field",
        "road, vein, continuous channel, or large crack composition",
        "shared directional light, grid, repeated constellation, or emissive sparkle"
      ],
      licenseRef: "license.internal-world-surface-v1",
      colorSpace: "sRGB",
      channels: "RGB",
      alpha: "implicit-opaque-255",
      anchor: [0, 0],
      microtileWeight: GOLD_R11.microtileWeight,
      blendSpace: "linear-color"
    },
    bed: {
      id: `${GOLD_R11.materialId}.bed`,
      master: "masters/world.surface.gold-gravel.bed.r11.master@4x.png",
      masterSize: [448, 448],
      logicalSize: [112, 112],
      sourceScale: 4,
      sampling: "world-anchored-euclidean-wrap",
      role: "quiet warm gravel matrix with low-amplitude toroidal infill stones"
    },
    microtiles: {
      idPattern: `${GOLD_R11.materialId}.microtile.case-00..15`,
      masterSheet: "masters/world.surface.gold-gravel.microtiles.r11.master-sheet@4x.png",
      sheetSize: [896, 896],
      layout: [4, 4],
      frameMasterSize: [224, 224],
      frameLogicalSize: [56, 56],
      caseCount: 16,
      caseBitOrder: ["NW", "NE", "SE", "SW"],
      caseIdFormula: "NW*8 + NE*4 + SE*2 + SW",
      runtimeRotationOrMirroringAllowed: false,
      edgeContract: "R7 oriented exact edge signatures; the analytic interior population reaches the boundary band",
      identityEnergyPlacement: "irregular internal three-tier gravel population"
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
      limitExclusive: GOLD_R11.correlationLimitExclusive,
      transformedMetricsCannotSubstitute: true,
      cannotOverrideVisualFailure: true
    },
    frozenBoundaries: {
      goldR10BytesAndHashesChanged: false,
      neutralR9BytesAndHashesChanged: false,
      forestR7BytesAndHashesChanged: false,
      caseHashChanged: false,
      runtimeOrDefaultAssetsChanged: false
    }
  };
}

export function createGoldR11SourceLineage(analysis: GoldR10SourceAnalysis) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R11.candidateId,
    inputRoot: "../../r10-inputs/gold-gravel-r10",
    sourceManifest: "../../r10-inputs/gold-gravel-r10/source-manifest.json",
    promptRecord: "../../r10-inputs/gold-gravel-r10/generation-prompts.md",
    licenseRecord: "assets/licenses/generated/world-surface-gold-gravel-r10-inputs.md",
    inputReuseReason: "R10 provenance and scalar-only extraction passed independent verification; R11 changes analytic material reconstruction only.",
    inputs: analysis.descriptors.map((descriptor) => ({
      id: descriptor.id,
      relative: descriptor.relative,
      sha256: descriptor.sha256,
      dimensions: [descriptor.width, descriptor.height]
    })),
    extractionContract: analysis.extractionContract,
    directPixelReuse: false,
    directCropOrResize: false,
    priorCandidateRasterUsed: false,
    runtimeImportAllowed: false
  };
}

export function createGoldR11ProcessingReport(
  analysis: GoldR10SourceAnalysis,
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: Record<string, unknown>
) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R11.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-gold-r11.ts",
    sourceLineage: createGoldR11SourceLineage(analysis),
    processing: {
      ...analysis.extractionContract,
      r11Reconstruction: [
        "three analytic pebble tiers at master radii 23-39, 12-23, and 5-12 px",
        "per-pebble random local highlight angle; no shared world or screen light direction",
        "irregular radial silhouette, broken highlight arc, opposing facet shade, and contact ring",
        "interior gravel is sampled through the outer energy band before exact R7 shared-edge signatures are applied"
      ],
      prohibitedOperationsConfirmedAbsent: [
        "source crop", "source resize", "source patch stamping",
        "source-coordinate sampling during output rasterization",
        "R10 candidate raster import", "runtime or atlas write"
      ]
    },
    knownRisks: {
      goldenHueMayMaskWeakStructure: true,
      largePebblesMayReadAsCoinsOrNodes: true,
      diagnosticFixedEdgeConstructionMayTraceIntoComposite: true,
      independentVisualFirstRequired: true,
      numericChecksCannotCloseVisualRisk: true
    },
    generationVersion: WORLD_SURFACE_R7.generationVersion,
    candidateRevision: 11,
    materialSeed: `0x${GOLD_R11.materialSeed.toString(16)}`,
    evidenceSeeds: GOLD_R11.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
    windows: GOLD_R11_WINDOWS,
    imageHashes,
    reproducibility
  };
}

export function createGoldR11Readme(): string {
  return `# Gold Gravel R11 native gravel identity candidate

Status: **isolated source-only authoring candidate; independent visual-first review required**.

R11 reuses the three independently provenance-checked R10 authoring inputs and their scalar-only
analysis. It does not reuse an R10 candidate raster. The reconstruction creates a new analytic,
three-tier rounded-gravel population with pebble-local highlight directions and contact shadows.

Review the native six-window color/grayscale contact before opening metrics. Mechanical, hash,
Pearson, and author observations cannot grant source-only visual approval.

## Reproduce

~~~bash
npm run asset:world-surface:gold-r11
npx vitest run tools/asset-pipeline/tests/world-surface-gold-r11.test.ts
~~~

This directory is not stable source, atlas input, Runtime content, human approval, or AAA evidence.
`;
}

export function createGoldR11Provenance(analysis: GoldR10SourceAnalysis): string {
  const lines = analysis.descriptors.map(
    (entry) => `- ${entry.id}: \`${entry.sha256}\` (${entry.width} × ${entry.height} RGB PNG)`
  );
  return `# Gold Gravel R11 provenance

- Candidate: ${GOLD_R11.candidateId}
- Creation date: 2026-08-02
- Operator: OpenAI Codex inside the Fluxloom repository
- Input lineage: frozen R10 OpenAI image-generation authoring inputs; no new generation in R11
- License: assets/licenses/generated/world-surface-gold-gravel-r10-inputs.md

${lines.join("\n")}

Only the previously verified scalar descriptors enter R11. Output pixels are newly reconstructed
from deterministic noise and analytic pebble geometry. No input crop, resize, patch, coordinate,
R10 candidate raster, external game asset, or upstream screenshot enters the output.
`;
}

export function createGoldR11AuthorQa(input: {
  readonly automatedPassed: boolean;
  readonly rawMaximum: number;
  readonly luminanceSpan: number;
  readonly gradientMean: number;
}): string {
  return `# Gold Gravel R11 author QA

Decision: **${input.automatedPassed ? "AUTHOR MECHANICAL GATES PASSED; INDEPENDENT SOURCE-ONLY DECISION PENDING" : "AUTHOR SOURCE QA FAIL"}**  
Independent visual-first: **required and not performed by this author**  
Source-only PASS / promotion / atlas / runtime / human / AAA: **false / false / false / false / false / false**

## Mechanical result

- Maximum absolute raw decoded 8-bit grayscale Pearson: \`${input.rawMaximum.toFixed(6)}\`, strict limit \`< ${GOLD_R11.correlationLimitExclusive}\`.
- Candidate luminance P05-P95 span: \`${input.luminanceSpan.toFixed(4)}\`; sampled gradient mean: \`${input.gradientMean.toFixed(6)}\`.
- All legal H/V/corner, negative overlap, six-window case, PNG, reproducibility, and ledger gates are mandatory.

## Author visual observation — not an independent result

The author sees discrete large, medium, and infill rounded stones in both native color and
grayscale. Broken pebble-local highlight arcs and contact shadows are substantially more legible
than R10's fine dirt-like pits. This observation is intentionally not recorded as a visual PASS.

## Self-assessed risks for independent lock

1. The warmer gold palette could still carry more identity than the silhouette; grayscale must be
   judged independently.
2. The largest stones could be misread as coins or resource nodes if their irregularity and mixed
   palette are insufficient.
3. Shared case-edge construction remains obvious under high gain. If a 56 px lattice or repeated
   edge constellation can be traced into any normal contact window, the candidate must fail.
4. Static source evidence says nothing about Runtime hierarchy, human approval, or AAA quality.
`;
}
