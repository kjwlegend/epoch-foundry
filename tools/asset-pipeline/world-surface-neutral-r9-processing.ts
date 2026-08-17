import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import { NEUTRAL_R9_WINDOWS } from "./world-surface-neutral-r9-report";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export function createNeutralR9ProcessingReport(
  analysis: NeutralR9SourceAnalysis,
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: Record<string, unknown>
) {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R9.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-neutral-r9.ts",
    sourceLineage: {
      root: "assets/source/sprites/world/world-surface-v1/materials/qa-source/r9-inputs/neutral-loam-r9",
      manifest: "source-manifest.json",
      prompts: "generation-prompts.md",
      license: "assets/licenses/generated/world-surface-neutral-loam-r9-inputs.md",
      descriptors: analysis.descriptors
    },
    processing: {
      ...analysis.extractionContract,
      lightingRemoval: {
        method: "least-squares normalized XY luma plane",
        usedFor: "source descriptor extraction only",
        outputLighting: "not copied; reconstructed marks have polarity without a shared light direction"
      },
      frequencySeparation: {
        sourceHigh: "abs(deLit center - 1 px symmetric ring mean)",
        sourceMeso: "abs(4 px symmetric ring mean - 12 px symmetric ring mean)",
        sourceCoarse: "abs(12 px symmetric ring mean - 28 px symmetric ring mean)",
        sourceSamplingStridePixels: 3
      },
      morphologyReconstruction: [
        "aggregate descriptors scale seeded irregular crumb clusters",
        "compacted-facet descriptors scale shallow broken analytic planes",
        "fine-particle descriptors scale seeded pore and particle density"
      ],
      prohibitedOperationsConfirmedAbsent: [
        "source crop",
        "source resize",
        "source patch stamping",
        "source-coordinate sampling during output rasterization",
        "source image import into master, atlas, or runtime"
      ]
    },
    sharedUnmodifiedArchitecture: [
      "world-surface-r7-corner-model.ts",
      "world-surface-r7-png.ts",
      "world-surface-r7-mosaic.ts",
      "world-surface-r7-evidence.ts",
      "world-surface-r7-qa.ts",
      "world-surface-r7-source-writer.ts",
      "world-surface-r7-png-validation.ts"
    ],
    generationVersion: WORLD_SURFACE_R7.generationVersion,
    candidateRevision: 9,
    materialSeed: `0x${NEUTRAL_R9.materialSeed.toString(16)}`,
    evidenceSeeds: NEUTRAL_R9.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
    windows: NEUTRAL_R9_WINDOWS,
    imageHashes,
    reproducibility
  };
}
