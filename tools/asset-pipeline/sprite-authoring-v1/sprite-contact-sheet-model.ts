import type {
  SpriteAuthoringManifest,
  SpriteDensity,
  SpriteDirection
} from "./sprite-authoring-model";
import type { PackedSpriteAtlas, PackedSpriteFrame } from "./sprite-atlas-model";

export type SpriteQaBackground = "checker" | "light" | "dark";
export type SpriteQaSampler = "nearest" | "linear";
export type SpriteQaScale = 0.5 | 1 | 1.8;

export interface SpriteQaPoint {
  readonly x: number;
  readonly y: number;
}

export interface SpriteQaSize {
  readonly width: number;
  readonly height: number;
}

export interface SpriteQaRect extends SpriteQaPoint, SpriteQaSize {}

/**
 * Pixel-free trim metadata. QA callers deliberately cannot provide loose-master
 * pixels: every visible pixel is extracted from a PackedSpriteAtlas.
 */
export interface SpriteQaFrameVariantMetadata {
  readonly frameId: string;
  readonly density: SpriteDensity;
  readonly sourceSize: SpriteQaSize;
  readonly spriteSourceRect: SpriteQaRect;
  readonly pivotWithinTrim: SpriteQaPoint;
}

export interface SpritePackedAtlasQaOptions {
  readonly maxPageWidth?: number;
  readonly maxPageHeight?: number;
}

export interface SpritePackedAtlasQaInput {
  readonly manifest: SpriteAuthoringManifest;
  readonly atlases: readonly PackedSpriteAtlas[];
  readonly frameVariants: readonly SpriteQaFrameVariantMetadata[];
  readonly options?: SpritePackedAtlasQaOptions;
}

export interface SpriteQaImagePage {
  readonly pageId: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

export interface SpriteQaPagedArtifact {
  readonly artifactId:
    | "contact-sheet"
    | "state-direction-matrix"
    | "alpha-edge-sheet"
    | "atlas-map"
    | "tile-seam-sheet";
  readonly pages: readonly SpriteQaImagePage[];
}

export interface SpriteQaPreviewView {
  readonly background: SpriteQaBackground;
  readonly scale: SpriteQaScale;
  readonly sampler: SpriteQaSampler;
  readonly rect: SpriteQaRect;
  readonly trimRect: SpriteQaRect;
  readonly anchor: SpriteQaPoint;
  readonly pivot: SpriteQaPoint;
}

export interface SpriteQaCardLookup {
  readonly cardId: string;
  readonly pageId: string;
  readonly rect: SpriteQaRect;
  readonly assetSetId: string;
  readonly frameId: string;
  readonly state: string;
  readonly direction: SpriteDirection;
  readonly frameIndex: number;
  readonly density: SpriteDensity;
  readonly atlasGroup: string;
  readonly packedRect: SpriteQaRect;
  readonly sourceSize: SpriteQaSize;
  readonly spriteSourceRect: SpriteQaRect;
  readonly trim: boolean;
  readonly pivotWithinTrim: SpriteQaPoint;
  readonly views: readonly SpriteQaPreviewView[];
}

export interface SpriteQaMatrixCell {
  readonly frameId: string;
  readonly frameIndex: number;
  readonly rect: SpriteQaRect;
  readonly isReducedMotionRepresentative: boolean;
  readonly eventIds: readonly string[];
}

export interface SpriteQaMatrixRow {
  readonly state: string;
  readonly direction: SpriteDirection;
  readonly playback: string;
  readonly cells: readonly SpriteQaMatrixCell[];
}

export interface SpriteQaMatrixLookup {
  readonly matrixId: string;
  readonly pageId: string;
  readonly rect: SpriteQaRect;
  readonly assetSetId: string;
  readonly density: SpriteDensity;
  readonly rows: readonly SpriteQaMatrixRow[];
}

export interface SpriteQaDensityParity {
  readonly frameId: string;
  readonly assetSetId: string;
  readonly oneX: {
    readonly atlasGroup: string;
    readonly packedRect: SpriteQaRect;
    readonly sourceSize: SpriteQaSize;
    readonly spriteSourceRect: SpriteQaRect;
    readonly pivotWithinTrim: SpriteQaPoint;
  };
  readonly twoX: {
    readonly atlasGroup: string;
    readonly packedRect: SpriteQaRect;
    readonly sourceSize: SpriteQaSize;
    readonly spriteSourceRect: SpriteQaRect;
    readonly pivotWithinTrim: SpriteQaPoint;
  };
  readonly sourceSizeExactDouble: boolean;
  readonly trimRectExactDouble: boolean;
  readonly pivotExactDouble: boolean;
  readonly status: "exact" | "review";
}

export interface SpriteQaAtlasMapFrame {
  readonly assetSetId: string;
  readonly frameId: string;
  readonly packedRect: SpriteQaRect;
  readonly outerRect: SpriteQaRect;
  readonly mapPackedRect: SpriteQaRect;
  readonly mapOuterRect: SpriteQaRect;
}

export interface SpriteQaAtlasMap {
  readonly pageId: string;
  readonly atlasGroup: string;
  readonly density: SpriteDensity;
  readonly atlasSize: SpriteQaSize;
  readonly mapRect: SpriteQaRect;
  readonly sampler: SpriteQaSampler;
  readonly frames: readonly SpriteQaAtlasMapFrame[];
}

export interface SpriteQaTileSeamLookup {
  readonly seamId: string;
  readonly pageId: string;
  readonly rect: SpriteQaRect;
  readonly repeatedPixelsRect: SpriteQaRect;
  readonly assetSetId: string;
  readonly frameId: string;
  readonly density: SpriteDensity;
  readonly tileSize: SpriteQaSize;
  readonly repeat: readonly [3, 3];
}

export interface SpriteQaAlphaEdgeLookup {
  readonly alphaEdgeId: string;
  readonly pageId: string;
  readonly rect: SpriteQaRect;
  readonly assetSetId: string;
  readonly frameId: string;
  readonly density: SpriteDensity;
  readonly checkerRect: SpriteQaRect;
  readonly lightRect: SpriteQaRect;
  readonly darkRect: SpriteQaRect;
  readonly alphaRect: SpriteQaRect;
}

export interface SpriteQaStateDirectionFrame {
  readonly frameId: string;
  readonly index: number;
  readonly durationMs: number;
  readonly eventIds: readonly string[];
  readonly isReducedMotionRepresentative: boolean;
}

export interface SpriteQaStateDirectionRow {
  readonly state: string;
  readonly direction: SpriteDirection;
  readonly playback: string;
  readonly frames: readonly SpriteQaStateDirectionFrame[];
}

export interface SpriteQaStateDirectionAssetSet {
  readonly assetSetId: string;
  readonly rows: readonly SpriteQaStateDirectionRow[];
}

export interface SpriteContactSheetJson {
  readonly schemaVersion: 1;
  readonly generator: "sprite-authoring-v1-packed-atlas-qa";
  readonly sourceSetId: string;
  readonly atlasSetId: string;
  readonly pixelSource: "packed-atlas-only";
  readonly previewScales: readonly {
    readonly scale: SpriteQaScale;
    readonly sampler: SpriteQaSampler;
  }[];
  readonly backgrounds: readonly SpriteQaBackground[];
  readonly pages: readonly {
    readonly artifactId: SpriteQaPagedArtifact["artifactId"];
    readonly pageId: string;
    readonly file: string;
    readonly size: SpriteQaSize;
  }[];
  readonly cards: readonly SpriteQaCardLookup[];
  readonly stateDirectionMapping: readonly SpriteQaStateDirectionAssetSet[];
  readonly matrices: readonly SpriteQaMatrixLookup[];
  readonly densityParity: readonly SpriteQaDensityParity[];
  readonly atlasMaps: readonly SpriteQaAtlasMap[];
  readonly tileSeams: readonly SpriteQaTileSeamLookup[];
  readonly alphaEdges: readonly SpriteQaAlphaEdgeLookup[];
}

export interface SpritePackedAtlasQaBundle {
  readonly contactSheet: SpriteQaPagedArtifact;
  readonly stateDirectionMatrix: SpriteQaPagedArtifact;
  readonly alphaEdgeSheet: SpriteQaPagedArtifact;
  readonly atlasMap: SpriteQaPagedArtifact;
  readonly tileSeamSheet: SpriteQaPagedArtifact;
  readonly contactSheetJson: SpriteContactSheetJson;
}

export interface SpriteQaOutputFile {
  readonly path: string;
  readonly content: Buffer;
}

export interface ExtractedPackedSpriteFrame {
  readonly atlas: PackedSpriteAtlas;
  readonly frame: PackedSpriteFrame;
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}
