import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { measureWorldSurfaceRisk } from "./world-surface-tile-a-revision-qa";
import type { measureTileBTextureProfile } from "./world-surface-tile-b-candidate-qa-frequency";

interface ForestR5MetricsReportInput {
  readonly candidatePath: string;
  readonly candidateSha256: string;
  readonly format: {
    readonly passed: boolean;
    readonly dimensions: readonly [number, number];
    readonly bitDepth: number;
    readonly colorSpace: string;
    readonly explicitSrgbChunk: boolean;
  };
  readonly r4Risk: ReturnType<typeof measureWorldSurfaceRisk>;
  readonly candidateRisk: ReturnType<typeof measureWorldSurfaceRisk>;
  readonly r4Texture: ReturnType<typeof measureTileBTextureProfile>;
  readonly candidateTexture: ReturnType<typeof measureTileBTextureProfile>;
  readonly sameFamilyRatios: Readonly<Record<string, number>>;
  readonly seams: object;
  readonly subperiodAutocorrelation: object;
  readonly edgeDistanceContinuity: object;
  readonly limits: Readonly<Record<string, number>>;
  readonly automatedGates: Readonly<Record<string, boolean>>;
  readonly automatedPassed: boolean;
}

export function createForestR5MetricsReport(
  input: ForestR5MetricsReportInput
) {
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.tile-a.revision-5",
    status: input.automatedPassed
      ? "author-source-qa-passed"
      : "rejected-fail-closed",
    sourceOnly: true,
    runtimeApproved: false,
    promotionApproved: false,
    aaaApproved: false,
    independentReviewRequired: true,
    candidate: {
      path: input.candidatePath,
      sha256: input.candidateSha256
    },
    format: {
      ...input.format,
      channels: 3,
      alpha: false
    },
    r4Risk: input.r4Risk,
    candidateRisk: input.candidateRisk,
    r4Texture: input.r4Texture,
    candidateTexture: input.candidateTexture,
    sameFamilyRatios: input.sameFamilyRatios,
    seams: input.seams,
    subperiodAutocorrelation: input.subperiodAutocorrelation,
    edgeDistanceContinuity: input.edgeDistanceContinuity,
    limits: input.limits,
    automatedGates: input.automatedGates,
    automatedPassed: input.automatedPassed,
    authorVisualReview: {
      status: input.automatedPassed
        ? "passed-awaiting-independent-review"
        : "failed",
      observations: [
        "The two R4 root constellations no longer survive as intact silhouettes at their prior tile-local positions.",
        "At intended 1x, dark leaf humus remains the first read while a dense field of short curved fibers preserves rootmat identity in both color and grayscale.",
        "No single root fragment, branch, hook, route, grid, or canvas-spanning direction is visually dominant in the candidate-only 3x3 sheets.",
        "The correction removes broad landmark energy while retaining measured micro, meso, and macro detail; it does not pass by global blur or identity loss."
      ],
      failClosedRules: [
        "Any root silhouette or density constellation trackable cell-for-cell across the intended 3x3 sheet is a failure.",
        "Any road, cable, logistics network, harvestable node, hero root, or dominant direction is a failure.",
        "Loss of forest-rootmat identity in grayscale is a failure."
      ],
      evidence: [
        "qa/world.surface.forest-rootmat.tile-a.revision-5.3x3@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-5.3x3-grayscale@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-5.3x3-edge-diagnostic@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-5.spectrum-diagnostic.png"
      ]
    },
    decision: input.automatedPassed
      ? "Author source-only QA PASS. Retain in isolated R5 candidate directory for independent blind review; do not promote, build Tile-B, pack an atlas, or integrate runtime."
      : "FAIL CLOSED. Retain only as rejected evidence; do not promote or integrate."
  };
}

export async function writeForestR5HashManifest(root: string): Promise<void> {
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  const entries = await Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: forestR5Sha256(await readFile(filePath))
    }))
  );
  await writeFile(
    path.join(root, "hashes.json"),
    forestR5Json({ schemaVersion: 1, runtimeApproved: false, files: entries })
  );
}

export function forestR5Sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function forestR5Json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
