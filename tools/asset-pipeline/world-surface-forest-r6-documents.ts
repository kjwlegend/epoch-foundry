import type { FOREST_R6_SETTINGS } from "./world-surface-forest-r6-authoring";

interface ForestR6DocumentContext {
  readonly masterSha256: string;
  readonly r4Sha256: string;
  readonly r5Sha256: string;
  readonly automatedPassed: boolean;
  readonly settings: typeof FOREST_R6_SETTINGS;
  readonly sameFamilyRatios: Readonly<Record<string, number>>;
  readonly risk: {
    readonly luminance: { readonly p95MinusP05: number };
    readonly orientation: { readonly dominantBinShare: number };
    readonly strongBrightLocalPeakFraction: number;
    readonly moderateBrightRidgeFraction: number;
    readonly quietAreaFraction: number;
  };
  readonly landmarkRisk: {
    readonly coarseEnvelopeStandardDeviation: number;
    readonly coarseEnvelopeP95MinusP05: number;
    readonly blockMeanCoefficientOfVariation: number;
    readonly largestBrightComponentArea: number;
    readonly largestBrightComponentSpan: number;
  };
}

export function createForestR6Readme(context: ForestR6DocumentContext): string {
  return `# Forest Rootmat Tile-A Revision 6

Status: **author source-only QA ${context.automatedPassed ? "PASS" : "FAIL"}; independent visual-first review required**.

R6 addresses the independent R5 rejection: a learned reviewer could still
track curled root/fiber combinations and the complete 224 px density envelope.
This revision is deterministically resynthesized from the same-material R5
candidate with ${context.settings.gmicMatchPatch[3]} x ${context.settings.gmicMatchPatch[3]} master-pixel patches. That is at most
${context.settings.maximumRetainedPatchLogicalPixels} logical pixels of retained local structure, so the failed curls, hooks,
neighbor relationships, and full-period density composition cannot survive as
intact arrangements. It contains no newly authored hero root, long line,
connected network, or low-frequency composition.

## Contents

- \`masters/\`: isolated 896 x 896 opaque RGB sRGB R6 candidate;
- \`source/\`: deterministic same-material microfelt resynthesis;
- \`qa/\`: intended-scale color/grayscale, edge, density, spectrum, and R5/R6
  comparison evidence;
- \`processing-report.json\`: fixed seed, generator parameters, tool version,
  reference hashes, and clean-room method boundary;
- \`metrics-report.json\`: format, seam, frequency, directionality, sub-period,
  edge-distance, gameplay-competition, and new landmark-risk gates;
- \`AUTHOR-QA.md\`: fail-closed author review;
- \`hashes.json\`: SHA-256 manifest for every retained candidate file.

## Reproduce

From the repository root:

\`\`\`bash
npx tsx tools/asset-pipeline/build-world-surface-forest-r6.ts
\`\`\`

The generator is integer-seeded, single-threaded, and uses no external or
image-generation raster. Its sole input is the project-local same-material R5
candidate. Repeated runs must produce byte-identical source, master, QA images,
reports, documents, and hash manifest.

## Boundary

This directory is not a stable-source promotion. It contains no Tile-B, atlas,
transition, manifest, or runtime output. \`promotionApproved\`,
\`runtimeApproved\`, and \`aaaApproved\` remain \`false\` until an independent
reviewer passes the intended-scale visual gate and later family/runtime gates
are completed.
`;
}

export function createForestR6AuthorQa(
  context: ForestR6DocumentContext
): string {
  const decision = context.automatedPassed
    ? "PASS, pending independent fail-closed review"
    : "FAIL CLOSED on author-side automated evidence";
  return `# Forest Rootmat R6 author source QA

- Candidate: \`world.surface.forest-rootmat.tile-a.revision-6\`
- Scope: single Tile-A, source-only
- Author decision: **${decision}**
- Promotion performed: **none**
- Runtime approval: **false**
- AAA approval: **false**

## Player-facing correction

R5 had no hard seam or dominant direction, yet its curled micro-roots and
neighboring fibers formed learnable constellations and a full-period density
cadence. R6 uses seeded match-patch resynthesis with ${context.settings.gmicMatchPatch[3]} x ${context.settings.gmicMatchPatch[3]} master-pixel
patches, then performs toroidal periodization and seamless-frame reconstruction.
The maximum retained patch is only ${context.settings.maximumRetainedPatchLogicalPixels} logical pixels, so a complete hook,
neighboring-fiber constellation, or tile-scale envelope cannot be copied intact.

At intended 1x, dark decomposed humus remains the first read. Warm, tiny thread
fragments preserve fibrous forest-floor identity in grayscale, while no single
mark can become a hook, route, hero root, harvestable node, or full-tile motif.

## Mechanical results

- author automated gate aggregate: **${context.automatedPassed ? "PASS" : "FAIL"}**;
- luma P95-P05: \`${fixed(context.risk.luminance.p95MinusP05)}\` (<= 0.14);
- dominant orientation share: \`${fixed(context.risk.orientation.dominantBinShare)}\` (<= 0.12);
- strong bright local peaks: \`${fixed(context.risk.strongBrightLocalPeakFraction)}\` (<= 0.012);
- moderate bright ridges: \`${fixed(context.risk.moderateBrightRidgeFraction)}\` (<= 0.12);
- quiet area: \`${fixed(context.risk.quietAreaFraction)}\` (>= 0.28);
- R6/R4 micro, meso, macro identity ratios:
  \`${fixed(context.sameFamilyRatios.micro ?? 0)} / ${fixed(context.sameFamilyRatios.meso ?? 0)} / ${fixed(context.sameFamilyRatios.macro ?? 0)}\`;
- coarse envelope standard deviation and P95-P05:
  \`${fixed(context.landmarkRisk.coarseEnvelopeStandardDeviation)} / ${fixed(context.landmarkRisk.coarseEnvelopeP95MinusP05)}\`;
- 16 px block-mean coefficient of variation:
  \`${fixed(context.landmarkRisk.blockMeanCoefficientOfVariation)}\`;
- largest local-bright component area/span:
  \`${context.landmarkRisk.largestBrightComponentArea} / ${context.landmarkRisk.largestBrightComponentSpan}\` logical pixels;

## Independent review order

1. \`qa/world.surface.forest-rootmat.tile-a.revision-6.3x3@1x.png\`
2. \`qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-grayscale@1x.png\`
3. \`qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-density-diagnostic@1x.png\`
4. \`qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-edge-diagnostic@1x.png\`
5. \`qa/world.surface.forest-rootmat.tile-a.revision-6.spectrum-diagnostic.png\`
6. R5/R6 comparison sheets, then reports and hashes

The density sheet uses a fixed neutral value of 128 and fixed 12x gain after a
16 logical-pixel toroidal blur. It is not independently normalized to make an
arbitrarily tiny residual envelope look high contrast.

Fail closed if any named root/fiber constellation or full-period density
envelope remains trackable in the first two unmodified sheets, even when every
numeric gate passes. Also fail if grayscale no longer reads as a subdued
forest-rootmat. An author PASS does not permit promotion, Tile-B creation,
atlas packing, or runtime use.
`;
}

export function createForestR6Provenance(
  context: ForestR6DocumentContext
): string {
  return `# Provenance - Forest Rootmat Revision 6

## Clean-room boundary

R6 is an original Fluxloom source candidate produced from the project-local R5
forest-rootmat candidate through deterministic same-material resynthesis. No
raster from another Fluxloom material, shapez, Dyson Sphere Program, a
commercial game, a screenshot, an external texture pack, or an image-generation
model is read by the authoring function. R4 is loaded only for same-material
measurement; R5 is both the sole clean-room authoring input and the failed
comparison reference.

- New image-generation calls: \`0\`
- Built-in image-generation outputs used as pixels: \`0\`
- External raster inputs used for authoring: \`0\`
- Project-local same-material raster inputs used for authoring: \`1\`
- R4 comparison SHA-256: \`${context.r4Sha256}\`
- R5 failed-candidate comparison SHA-256: \`${context.r5Sha256}\`

The image-generation skill was considered because the deliverable is a raster
asset, but its own deterministic-code exception applies: this revision must be
byte-reproducible and must eliminate learned full-period composition. The
project-native procedural path is therefore the compliant production method.

## Deterministic authoring method

1. G'MIC \`4.0.3\` runs single-threaded with fixed seed
   \`${context.settings.gmicSeed}\` and match-patch settings
   \`${context.settings.gmicMatchPatch.join(",")}\`.
2. A ${context.settings.gmicMatchPatch[3]} x ${context.settings.gmicMatchPatch[3]} master-pixel patch can retain only sub-pixel logical
   microstructure. It cannot copy an R5 curl, neighboring-fiber constellation,
   or full-224-pixel density organization intact.
3. The resynthesis is periodized, cropped to ${context.settings.width} x ${context.settings.height}, repaired with a
   \`${context.settings.seamlessFrame.join(",")}\` seamless frame, and Poisson-periodized.
4. A toroidal ${context.settings.broadEnvelopeRadiusMasterPixels} px box field is subtracted at fixed weight
   \`${1 - context.settings.retainedBroadEnvelopeWeight}\` to remove residual tile-scale density drift while retaining
   micro/meso/macro identity energy. The result is encoded by the repository PNG
   encoder as an opaque 8-bit RGB sRGB master; no manual bitmap retouching occurs.
5. All intended-scale sheets and reports are regenerated from the encoded
   master. No edge borrowing, post-export pixel repair, runtime integration, or
   manual bitmap retouching is performed.

## Tool and approval boundary

- Authoring date: \`2026-08-02\`
- Authoring entry: \`tools/asset-pipeline/build-world-surface-forest-r6.ts\`
- Authoring module: \`tools/asset-pipeline/world-surface-forest-r6-authoring.ts\`
- Master SHA-256: \`${context.masterSha256}\`
- Independent review: required, not performed by this author
- \`promotionApproved: false\`
- \`runtimeApproved: false\`
- \`aaaApproved: false\`
`;
}

export function createForestR6ExportSpec(
  context: ForestR6DocumentContext
): object {
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.tile-a.revision-6",
    status: context.automatedPassed
      ? "author-source-qa-passed-isolated-candidate"
      : "author-source-qa-failed-isolated-candidate",
    sourceOnly: true,
    runtimeApproved: false,
    promotionApproved: false,
    aaaApproved: false,
    createdAt: "2026-08-02",
    generation: {
      newImageGenerationCalls: 0,
      externalRasterInputs: 0,
      sameMaterialRasterInputs: 1,
      deterministicEntry:
        "tools/asset-pipeline/build-world-surface-forest-r6.ts"
    },
    master: {
      path: "masters/world.surface.forest-rootmat.tile-a.revision-6.master.png",
      width: context.settings.width,
      height: context.settings.height,
      logicalPeriod: [context.settings.logicalPeriod, context.settings.logicalPeriod],
      colorSpace: "sRGB",
      bitDepth: 8,
      channels: 3,
      alpha: false,
      anchor: [0, 0]
    },
    materialIdentity: {
      functionalName: "forest rootmat",
      firstRead: "dark decomposed leaf humus",
      nonColorRead:
        "dense sub-pixel root-fiber and leaf-decay microstructure without intact named marks",
      maximumRetainedPatchLogicalPixels:
        context.settings.maximumRetainedPatchLogicalPixels,
      forbidden: [
        "named or hero root",
        "curve, hook, or long line",
        "connected wire or logistics network",
        "road, route, grid, full-period density envelope, or dominant direction",
        "resource-node or harvestable silhouette"
      ]
    },
    qa: {
      report: "metrics-report.json",
      authorAutomatedGates: context.automatedPassed ? "passed" : "failed",
      authorVisualGate: context.automatedPassed
        ? "passed-awaiting-independent-review"
        : "failed",
      independentReviewRequired: true
    },
    nonGoals: [
      "stable Tile-A promotion",
      "Tile-B production",
      "A/B family approval",
      "transition or atlas generation",
      "runtime integration",
      "simulation, content, gameplay, save, or UI changes",
      "AAA approval"
    ]
  };
}

function fixed(value: number): string {
  return value.toFixed(6);
}
