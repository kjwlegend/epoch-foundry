import { WORLD_SURFACE_R7 } from "./world-surface-r7-corner-model";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import { NEUTRAL_R8_WINDOWS } from "./world-surface-neutral-r8-report";

export function createNeutralR8ProcessingReport(
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: Record<string, unknown>
) {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R8.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-neutral-r8.ts",
    sharedUnmodifiedArchitecture: [
      "world-surface-r7-corner-model.ts",
      "world-surface-r7-png.ts",
      "world-surface-r7-mosaic.ts",
      "world-surface-r7-evidence.ts",
      "world-surface-r7-qa.ts",
      "world-surface-r7-source-writer.ts",
      "world-surface-r7-png-validation.ts"
    ],
    r8Authoring: [
      "world-surface-neutral-r8-bed-authoring.ts",
      "world-surface-neutral-r8-microtile-authoring.ts",
      "world-surface-neutral-r8-drawing.ts",
      "world-surface-neutral-r8-boundary.ts"
    ],
    nodeVersion: process.version,
    inputs: {
      externalRasterInputs: 0,
      gameAssetInputs: 0,
      imageGenerationCalls: 0,
      neutralR7PixelInputs: 0,
      oldNeutralB1ToB4PixelInputs: 0,
      forestExpressivePixelInputs: 0
    },
    generationVersion: WORLD_SURFACE_R7.generationVersion,
    candidateRevision: 8,
    materialSeed: `0x${NEUTRAL_R8.materialSeed.toString(16)}`,
    evidenceSeeds: NEUTRAL_R8.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
    windows: NEUTRAL_R8_WINDOWS,
    imageHashes,
    reproducibility
  };
}
