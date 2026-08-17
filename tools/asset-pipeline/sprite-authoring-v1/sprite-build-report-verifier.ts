import type {
  SpriteBuildReport,
  SpriteFileHashLedger,
  SpriteSetManifest
} from "./sprite-output-manifest-model";
import {
  arrayValue,
  exactKeys,
  integerValue,
  literalValue,
  nonEmptyArrayValue,
  recordValue,
  stringValue,
  uniqueValues
} from "./sprite-manifest-value-guards";
import { parseCandidatePromotion } from "./sprite-candidate-manifest-parser";
import {
  assertSorted,
  frameIdValue,
  parseCanonicalJson,
  sha256Value,
  stableId,
  validateSourcePath
} from "./sprite-verifier-values";

const REQUIRED_CHECKS = [
  "atlas-frame-coverage",
  "output-path-safety",
  "source-hash-integrity",
  "two-density-metadata"
] as const;

export function parseAndVerifySpriteBuildReport(
  bytes: Buffer,
  manifest: SpriteSetManifest,
  ledger: SpriteFileHashLedger
): SpriteBuildReport {
  const value = parseCanonicalJson(bytes, "build-report.json");
  const root = recordValue(value, "build-report.json");
  exactKeys(root, [
    "schemaVersion", "status", "tool", "source", "counts", "determinism", "checks", "promotion"
  ], "build-report.json");
  literalValue(root.schemaVersion, 1, "build report schemaVersion");
  literalValue(root.status, "candidate", "build report status");
  literalValue(root.tool, "sprite-authoring-v1", "build report tool");
  parseReportSource(root.source);
  parseReportCounts(root.counts);
  parseReportDeterminism(root.determinism);
  parseReportChecks(root.checks);
  parseCandidatePromotion(root.promotion, "build report promotion");
  const report = value as SpriteBuildReport;
  verifyReportGraph(report, manifest, ledger);
  return report;
}

function parseReportSource(value: unknown): void {
  const source = recordValue(value, "build report source");
  exactKeys(source, ["sourceSetId", "atlasSetId", "authoringManifest", "files"], "build report source");
  stableId(source.sourceSetId, "build report sourceSetId", "source.sprite.");
  stableId(source.atlasSetId, "build report atlasSetId", "atlas.sprite.");
  const authoring = recordValue(source.authoringManifest, "build report authoringManifest");
  exactKeys(authoring, ["file", "sha256"], "build report authoringManifest");
  literalValue(authoring.file, "authoring-manifest.json", "build report authoringManifest.file");
  sha256Value(authoring.sha256, "build report authoringManifest.sha256");
  nonEmptyArrayValue(source.files, "build report source files").forEach((entry, index) => {
    const context = `build report source files[${index}]`;
    const file = recordValue(entry, context);
    exactKeys(file, ["frameId", "file", "sha256", "bytes"], context);
    frameIdValue(file.frameId, `${context}.frameId`);
    validateSourcePath(stringValue(file.file, `${context}.file`));
    sha256Value(file.sha256, `${context}.sha256`);
    integerValue(file.bytes, `${context}.bytes`, 1);
  });
}

function parseReportCounts(value: unknown): void {
  const counts = recordValue(value, "build report counts");
  exactKeys(counts, [
    "assetSets", "sourceFrames", "trimmedRasters", "packedAtlases",
    "packedFrames", "hashedFiles", "bundleFiles"
  ], "build report counts");
  for (const key of Object.keys(counts)) integerValue(counts[key], `build report counts.${key}`, 1);
}

function parseReportDeterminism(value: unknown): void {
  const context = "build report determinism";
  const determinism = recordValue(value, context);
  exactKeys(determinism, ["ordering", "timestampsIncluded", "randomnessIncluded", "atlasRotation"], context);
  literalValue(determinism.ordering, "unicode-code-point", `${context}.ordering`);
  literalValue(determinism.timestampsIncluded, false, `${context}.timestampsIncluded`);
  literalValue(determinism.randomnessIncluded, false, `${context}.randomnessIncluded`);
  literalValue(determinism.atlasRotation, false, `${context}.atlasRotation`);
}

function parseReportChecks(value: unknown): void {
  const checks = arrayValue(value, "build report checks");
  if (checks.length !== REQUIRED_CHECKS.length) throw new Error("build report checks are incomplete");
  checks.forEach((entry, index) => {
    const context = `build report checks[${index}]`;
    const check = recordValue(entry, context);
    exactKeys(check, ["checkId", "status"], context);
    literalValue(check.checkId, REQUIRED_CHECKS[index] as string, `${context}.checkId`);
    literalValue(check.status, "passed", `${context}.status`);
  });
}

function verifyReportGraph(
  report: SpriteBuildReport,
  manifest: SpriteSetManifest,
  ledger: SpriteFileHashLedger
): void {
  if (report.source.sourceSetId !== manifest.sourceSetId || report.source.atlasSetId !== manifest.atlasSetId) {
    throw new Error("Build report source IDs do not match sprite manifest");
  }
  assertSorted(report.source.files.map((file) => file.frameId), "build report source files");
  uniqueValues(report.source.files.map((file) => file.frameId), "build report source frame IDs");
  const frames = new Map(manifest.frames.map((frame) => [frame.frameId, frame]));
  if (report.source.files.length !== frames.size) throw new Error("Build report source frame count mismatch");
  for (const source of report.source.files) {
    const frame = frames.get(source.frameId);
    if (!frame || frame.source.file !== source.file || frame.source.sha256 !== source.sha256) {
      throw new Error(`Build report source metadata mismatch: ${source.frameId}`);
    }
  }
  const expected = {
    assetSets: manifest.assetSets.length,
    sourceFrames: manifest.frames.length,
    trimmedRasters: manifest.frames.length * 2,
    packedAtlases: manifest.atlases.length,
    packedFrames: manifest.frames.length * 2,
    hashedFiles: ledger.files.length,
    bundleFiles: ledger.files.length + 2
  };
  for (const [key, value] of Object.entries(expected)) {
    if (report.counts[key as keyof typeof expected] !== value) {
      throw new Error(`Build report count mismatch for ${key}`);
    }
  }
}
