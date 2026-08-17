export interface MachineCandidateReleaseInput {
  readonly sourceSet: string;
  readonly repoRoot: string;
  readonly sourceRoot: string;
  readonly generatedRoot: string;
  readonly licensePath: string;
}

export interface CandidateManifestFrame {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CandidateManifestAsset {
  readonly id: string;
  readonly file: string;
  readonly logicalSize: readonly number[];
  readonly outputPixels: readonly number[];
  readonly anchor: readonly number[];
  readonly sha256: string;
}

export interface CandidateManifest {
  readonly schemaVersion: number;
  readonly status: string;
  readonly source: string;
  readonly sourceSha256: string;
  readonly contactSheet: {
    readonly file: string;
    readonly sha256: string;
  };
  readonly edgeCheck: {
    readonly file: string;
    readonly sha256: string;
  };
  readonly atlas: {
    readonly file: string;
    readonly sha256: string;
    readonly outputPixels: readonly number[];
    readonly padding: number;
    readonly edgeSafety: {
      readonly strategy: string;
      readonly transparentGuardPixels: number;
      readonly extrusionPixels: number;
      readonly mipmaps: boolean;
    };
    readonly frames: readonly CandidateManifestFrame[];
  };
  readonly assets: readonly CandidateManifestAsset[];
}

export interface VerifiedFile {
  readonly bytes: number;
  readonly sha256: string;
}

export interface ProvenanceChecks {
  readonly generatedTool: true;
  readonly originalBoundary: true;
  readonly sourceHash: true;
  readonly permittedUse: true;
  readonly modificationNotes: true;
}

export interface PngDimensions {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  readonly colorType: number;
}

export interface MachineCandidateReleaseReport {
  readonly schemaVersion: 1;
  readonly status: "passed";
  readonly sourceSet: {
    readonly id: string;
    readonly exportSpec: string;
    readonly source: string;
    readonly generated: string;
    readonly license: string;
    readonly exportSpecSha256: string;
    readonly sourceSha256: string;
    readonly licenseSha256: string;
  };
  readonly frames: {
    readonly count: number;
    readonly ids: readonly string[];
  };
  readonly files: {
    readonly count: number;
    readonly totalBytes: number;
    readonly generated: Readonly<Record<string, VerifiedFile>>;
  };
  readonly atlas: {
    readonly file: string;
    readonly width: number;
    readonly height: number;
    readonly padding: number;
    readonly sha256: string;
    readonly rgba: true;
  };
  readonly edgeSafety: {
    readonly passed: true;
    readonly strategy: "untrimmed-transparent-guard";
    readonly transparentGuardPixels: number;
    readonly extrusionPixels: 0;
    readonly mipmaps: false;
  };
  readonly pixelConsistency: {
    readonly passed: true;
    readonly matchedFrames: number;
    readonly dimensions: Readonly<Record<string, PngDimensions>>;
  };
  readonly deterministicRebuild: {
    readonly passed: true;
    readonly fileCount: number;
    readonly files: Readonly<Record<string, VerifiedFile>>;
  };
  readonly provenance: {
    readonly passed: true;
    readonly checks: ProvenanceChecks;
  };
  readonly checks: {
    readonly manifest: true;
    readonly exportSpec: true;
    readonly source: true;
    readonly license: true;
    readonly hashes: true;
    readonly dimensions: true;
    readonly frameBounds: true;
    readonly frameSeparation: true;
    readonly idSets: true;
    readonly rgbaPixels: true;
    readonly edgeSafety: true;
    readonly deterministicRebuild: true;
  };
}
