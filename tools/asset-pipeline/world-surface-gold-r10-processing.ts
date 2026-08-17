import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import { GOLD_R10_WINDOWS } from "./world-surface-gold-r10-report";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function createGoldR10ProcessingReport(
  analysis: GoldR10SourceAnalysis,
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: Record<string, unknown>
) {
  return {
    schemaVersion: 1,
    candidateId: GOLD_R10.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-gold-r10.ts",
    sourceLineage: {
      root: "assets/source/sprites/world/world-surface-v1/materials/qa-source/r10-inputs/gold-gravel-r10",
      manifest: "source-manifest.json",
      prompts: "generation-prompts.md",
      license: "assets/licenses/generated/world-surface-gold-gravel-r10-inputs.md",
      descriptors: analysis.descriptors
    },
    processing: {
      ...analysis.extractionContract,
      lightingRemoval: {
        method: "least-squares normalized XY luma plane",
        usedFor: "source descriptor extraction only",
        outputLighting: "not copied; reconstructed marks use radial or alternating albedo without a shared light direction"
      },
      frequencySeparation: {
        sourceHigh: "abs(deLit center - 1 px symmetric ring mean)",
        sourceMeso: "abs(4 px symmetric ring mean - 12 px symmetric ring mean)",
        sourceCoarse: "abs(12 px symmetric ring mean - 28 px symmetric ring mean)",
        sourceSamplingStridePixels: 3
      },
      morphologyReconstruction: [
        "rounded-gravel descriptors scale seeded radial pebble silhouettes",
        "sparkle-trough descriptors scale short disconnected alternating fleck sequences",
        "alluvial-striation descriptors scale short interrupted multi-angle analytic curves"
      ],
      prohibitedOperationsConfirmedAbsent: [
        "source crop", "source resize", "source patch stamping",
        "source-coordinate sampling during output rasterization",
        "source image import into master, atlas, or runtime"
      ]
    },
    knownSourceCompositionRisks: {
      sparkleTrough: "accepted source still contains memorable C/crescent rhythm",
      alluvialStriation: "accepted source still contains repeated diagonal wave bundles",
      containment: "only scalar descriptors leave the decoder; source placement, curves, and coordinates never enter output rasterization",
      independentVisualRequirement: "review identity, microtile-only, and six native mosaics for any surviving crescent rhythm or diagonal wave bundle before reading metrics",
      rawPearsonCannotCloseRisk: true
    },
    sharedUnmodifiedArchitecture: [
      "world-surface-r7-corner-model.ts", "world-surface-r7-png.ts",
      "world-surface-r7-mosaic.ts", "world-surface-r7-evidence.ts",
      "world-surface-r7-qa.ts", "world-surface-r7-source-writer.ts",
      "world-surface-r7-png-validation.ts", "world-surface-neutral-r9-fields.ts",
      "world-surface-neutral-r9-correlation.ts", "world-surface-neutral-r9-identity-qa.ts"
    ],
    generationVersion: WORLD_SURFACE_R7.generationVersion,
    candidateRevision: 10,
    materialSeed: `0x${GOLD_R10.materialSeed.toString(16)}`,
    evidenceSeeds: GOLD_R10.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
    windows: GOLD_R10_WINDOWS,
    imageHashes,
    reproducibility
  };
}

