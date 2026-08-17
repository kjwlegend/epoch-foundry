import type {
  CandidateManifest,
  MachineCandidateReleaseReport,
  PngDimensions,
  ProvenanceChecks,
  VerifiedFile
} from "./machine-candidate-release-model";
import {
  repoRelativePath,
  sha256
} from "./machine-candidate-release-file-set";

export function createMachineCandidateReleaseReport(input: {
  readonly sourceSet: string;
  readonly repoRoot: string;
  readonly exportSpecPath: string;
  readonly sourcePath: string;
  readonly generatedRoot: string;
  readonly licensePath: string;
  readonly exportSpecBytes: Buffer;
  readonly sourceBytes: Buffer;
  readonly licenseBytes: Buffer;
  readonly frameIds: readonly string[];
  readonly generatedFiles: Readonly<Record<string, VerifiedFile>>;
  readonly rebuiltFiles: Readonly<Record<string, VerifiedFile>>;
  readonly manifest: CandidateManifest;
  readonly atlasSize: readonly [number, number];
  readonly matchedFrames: number;
  readonly transparentGuardPixels: number;
  readonly dimensions: Readonly<Record<string, PngDimensions>>;
  readonly provenance: ProvenanceChecks;
}): MachineCandidateReleaseReport {
  const totalBytes =
    input.exportSpecBytes.byteLength +
    input.sourceBytes.byteLength +
    input.licenseBytes.byteLength +
    Object.values(input.generatedFiles).reduce(
      (total, file) => total + file.bytes,
      0
    );
  return {
    schemaVersion: 1,
    status: "passed",
    sourceSet: {
      id: input.sourceSet,
      exportSpec: repoRelativePath(
        input.repoRoot,
        input.exportSpecPath
      ),
      source: repoRelativePath(input.repoRoot, input.sourcePath),
      generated: repoRelativePath(
        input.repoRoot,
        input.generatedRoot
      ),
      license: repoRelativePath(
        input.repoRoot,
        input.licensePath
      ),
      exportSpecSha256: sha256(input.exportSpecBytes),
      sourceSha256: sha256(input.sourceBytes),
      licenseSha256: sha256(input.licenseBytes)
    },
    frames: {
      count: input.frameIds.length,
      ids: input.frameIds
    },
    files: {
      count: Object.keys(input.generatedFiles).length + 3,
      totalBytes,
      generated: input.generatedFiles
    },
    atlas: {
      file: input.manifest.atlas.file,
      width: input.atlasSize[0],
      height: input.atlasSize[1],
      padding: input.manifest.atlas.padding,
      sha256: input.manifest.atlas.sha256,
      rgba: true
    },
    edgeSafety: {
      passed: true,
      strategy: "untrimmed-transparent-guard",
      transparentGuardPixels:
        input.transparentGuardPixels,
      extrusionPixels: 0,
      mipmaps: false
    },
    pixelConsistency: {
      passed: true,
      matchedFrames: input.matchedFrames,
      dimensions: input.dimensions
    },
    deterministicRebuild: {
      passed: true,
      fileCount: Object.keys(input.rebuiltFiles).length,
      files: input.rebuiltFiles
    },
    provenance: {
      passed: true,
      checks: input.provenance
    },
    checks: {
      manifest: true,
      exportSpec: true,
      source: true,
      license: true,
      hashes: true,
      dimensions: true,
      frameBounds: true,
      frameSeparation: true,
      idSets: true,
      rgbaPixels: true,
      edgeSafety: true,
      deterministicRebuild: true
    }
  };
}
