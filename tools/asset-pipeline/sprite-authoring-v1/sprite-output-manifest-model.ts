import type {
  SpriteDensity,
  SpriteDirection,
  SpriteEdgeMode,
  SpriteFamily,
  SpriteKind,
  SpritePlayback,
  ValidatedSpriteSourceSet
} from "./sprite-authoring-model";
import type { PackedSpriteAtlas } from "./sprite-atlas-model";
import type { TrimmedSpriteRaster } from "./sprite-raster-trim";

export type SpriteCandidateFileContent = string | Uint8Array;

export interface SpriteCandidateFileInput {
  readonly path: string;
  readonly content: SpriteCandidateFileContent;
  readonly expectedSha256?: string;
}

export interface SpritePackedAtlasFileInput extends SpriteCandidateFileInput {
  readonly atlas: PackedSpriteAtlas;
}

export interface CreateSpriteCandidateOutputInput {
  readonly sourceSet: ValidatedSpriteSourceSet;
  readonly rasters: readonly TrimmedSpriteRaster[];
  readonly atlases: readonly SpritePackedAtlasFileInput[];
  readonly additionalFiles?: readonly SpriteCandidateFileInput[];
}

export interface SpriteOutputSize {
  readonly width: number;
  readonly height: number;
}

export interface SpriteOutputRect extends SpriteOutputSize {
  readonly x: number;
  readonly y: number;
}

export interface SpriteOutputPoint {
  readonly x: number;
  readonly y: number;
}

export interface SpriteSetManifestAtlas {
  readonly atlasGroup: string;
  readonly density: SpriteDensity;
  readonly file: string;
  readonly sha256: string;
  readonly size: SpriteOutputSize;
  readonly padding: number;
  readonly extrusion: number;
}

export interface SpriteSetManifestCoverage {
  readonly state: string;
  readonly directions: readonly SpriteDirection[];
  readonly frameCount: number;
  readonly playback: SpritePlayback;
  readonly reducedMotionFrame: number;
}

export interface SpriteSetManifestAssetSet {
  readonly assetSetId: string;
  readonly family: SpriteFamily;
  readonly kind: SpriteKind;
  readonly atlasGroup: string;
  readonly logicalSize: SpriteOutputSize;
  readonly footprint: SpriteOutputSize;
  readonly anchor: SpriteOutputPoint;
  readonly pivot: SpriteOutputPoint;
  readonly trim: boolean;
  readonly edgeMode: SpriteEdgeMode;
  readonly coverage: readonly SpriteSetManifestCoverage[];
}

export interface SpriteSetManifestFrameVariant {
  readonly density: SpriteDensity;
  readonly atlasGroup: string;
  readonly atlasFile: string;
  readonly sourceSize: SpriteOutputSize;
  readonly spriteSourceRect: SpriteOutputRect;
  readonly pivotWithinTrim: SpriteOutputPoint;
  readonly packedRect: SpriteOutputRect;
}

export interface SpriteSetManifestFrameEvent {
  readonly eventId: string;
  readonly offsetMs: number;
}

export interface SpriteSetManifestFrame {
  readonly frameId: string;
  readonly assetSetId: string;
  readonly state: string;
  readonly direction: SpriteDirection;
  readonly index: number;
  readonly durationMs: number;
  readonly events: readonly SpriteSetManifestFrameEvent[];
  readonly source: {
    readonly file: string;
    readonly sha256: string;
  };
  readonly variants: readonly SpriteSetManifestFrameVariant[];
}

export interface SpriteSetManifest {
  readonly schemaVersion: 1;
  readonly status: "candidate";
  readonly sourceSetId: string;
  readonly atlasSetId: string;
  readonly licenseRef: string;
  readonly rendering: {
    readonly colorSpace: "sRGB";
    readonly alphaMode: "straight";
    readonly outputDensities: readonly [1, 2];
    readonly rotation: false;
    readonly mipmaps: false;
  };
  readonly atlases: readonly SpriteSetManifestAtlas[];
  readonly assetSets: readonly SpriteSetManifestAssetSet[];
  readonly frames: readonly SpriteSetManifestFrame[];
  readonly promotion: {
    readonly status: "not-promoted";
    readonly runtimeManifestChanged: false;
  };
}

export interface SpriteBuildReport {
  readonly schemaVersion: 1;
  readonly status: "candidate";
  readonly tool: "sprite-authoring-v1";
  readonly source: {
    readonly sourceSetId: string;
    readonly atlasSetId: string;
    readonly authoringManifest: {
      readonly file: "authoring-manifest.json";
      readonly sha256: string;
    };
    readonly files: readonly {
      readonly frameId: string;
      readonly file: string;
      readonly sha256: string;
      readonly bytes: number;
    }[];
  };
  readonly counts: {
    readonly assetSets: number;
    readonly sourceFrames: number;
    readonly trimmedRasters: number;
    readonly packedAtlases: number;
    readonly packedFrames: number;
    readonly hashedFiles: number;
    readonly bundleFiles: number;
  };
  readonly determinism: {
    readonly ordering: "unicode-code-point";
    readonly timestampsIncluded: false;
    readonly randomnessIncluded: false;
    readonly atlasRotation: false;
  };
  readonly checks: readonly {
    readonly checkId: string;
    readonly status: "passed";
  }[];
  readonly promotion: {
    readonly status: "not-promoted";
    readonly runtimeManifestChanged: false;
  };
}

export interface SpriteFileHashEntry {
  readonly path: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface SpriteFileHashLedger {
  readonly schemaVersion: 1;
  readonly status: "candidate";
  readonly algorithm: "sha256";
  readonly ordering: "unicode-code-point";
  readonly excludedSelfFiles: readonly ["hashes.json", "hashes.sha256"];
  readonly files: readonly SpriteFileHashEntry[];
}

export interface SpriteHashLedgerArtifacts {
  readonly ledger: SpriteFileHashLedger;
  readonly hashesJson: string;
  readonly hashesSha256: string;
}

export interface SpriteCandidateOutputFile {
  readonly path: string;
  readonly content: Buffer;
}

export interface SpriteCandidateOutput {
  readonly spriteSetManifest: SpriteSetManifest;
  readonly buildReport: SpriteBuildReport;
  readonly hashLedger: SpriteFileHashLedger;
  readonly serialized: {
    readonly spriteSetManifest: string;
    readonly buildReport: string;
    readonly hashesJson: string;
    readonly hashesSha256: string;
  };
  readonly files: readonly SpriteCandidateOutputFile[];
}
