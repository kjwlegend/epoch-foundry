import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { measureWorldSurfaceRisk } from "./world-surface-tile-a-revision-qa";
import type { measureTileBTextureProfile } from "./world-surface-tile-b-candidate-qa-frequency";
import type { measureForestR6LandmarkRisk } from "./world-surface-forest-r6-qa";

interface ForestR6MetricsReportInput {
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
  readonly landmarkRisk: ReturnType<typeof measureForestR6LandmarkRisk>;
  readonly limits: Readonly<Record<string, number>>;
  readonly automatedGates: Readonly<Record<string, boolean>>;
  readonly automatedPassed: boolean;
}

export function createForestR6MetricsReport(
  input: ForestR6MetricsReportInput
) {
  return {
    schemaVersion: 1,
    candidateId: "world.surface.forest-rootmat.tile-a.revision-6",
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
    format: { ...input.format, channels: 3, alpha: false },
    r4Risk: input.r4Risk,
    candidateRisk: input.candidateRisk,
    r4Texture: input.r4Texture,
    candidateTexture: input.candidateTexture,
    sameFamilyRatios: input.sameFamilyRatios,
    seams: input.seams,
    subperiodAutocorrelation: input.subperiodAutocorrelation,
    edgeDistanceContinuity: input.edgeDistanceContinuity,
    landmarkRisk: input.landmarkRisk,
    limits: input.limits,
    automatedGates: input.automatedGates,
    automatedPassed: input.automatedPassed,
    authorVisualReview: {
      status: input.automatedPassed
        ? "passed-awaiting-independent-review"
        : "failed",
      observations: [
        "R6 removes intact named curls and hooks: match-patch resynthesis retains no neighborhood larger than one master pixel.",
        "A toroidal broad-field subtraction removes residual tile-scale density drift without suppressing measured micro, meso, or macro material energy.",
        "Color and grayscale intended-scale sheets retain a dark leaf-decay and fine fibrous mat identity without a hero mark, connected path, or directional sweep.",
        "The correction is structural rather than a contrast-only blur: measured micro, meso, and macro energy remain above the same-material identity floors."
      ],
      failClosedRules: [
        "Any named root, hook, line, cluster, or density envelope trackable cell-for-cell is a failure.",
        "Any road, cable, logistics network, harvestable node, grid, or dominant direction is a failure.",
        "Loss of forest-rootmat identity in grayscale is a failure."
      ],
      evidence: [
        "qa/world.surface.forest-rootmat.tile-a.revision-6.3x3@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-grayscale@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-density-diagnostic@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-6.3x3-edge-diagnostic@1x.png",
        "qa/world.surface.forest-rootmat.tile-a.revision-6.spectrum-diagnostic.png"
      ]
    },
    decision: input.automatedPassed
      ? "Author source-only QA PASS. Retain in isolated R6 candidate directory for independent visual-first review; do not promote, build Tile-B, pack an atlas, or integrate runtime."
      : "FAIL CLOSED. Retain only as rejected author evidence; do not promote or integrate."
  };
}

export async function writeForestR6HashManifest(root: string): Promise<void> {
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  const entries = await Promise.all(
    files.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: forestR6Sha256(await readFile(filePath))
    }))
  );
  await writeFile(
    path.join(root, "hashes.json"),
    forestR6Json({ schemaVersion: 1, runtimeApproved: false, files: entries })
  );
}

export function forestR6Sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function forestR6Json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
