export type SpriteDensity = 1 | 2;
export type SpriteDirection = "north" | "east" | "south" | "west" | "fixed";
export type SpriteEdgeMode = "clamp" | "wrap";
export type SpritePlayback = "hold" | "loop" | "once" | "ping-pong";
export type SpriteFamily =
  | "building"
  | "transport"
  | "item"
  | "deposit"
  | "tile"
  | "ui-icon"
  | "vfx";
export type SpriteKind = "world-sprite" | "tile" | "ui-icon" | "vfx";

export interface SpriteRenderingDefinition {
  readonly colorSpace: "sRGB";
  readonly alphaMode: "straight";
  readonly outputDensities: readonly [1, 2];
  readonly maxAtlasEdge: 2048;
  readonly rotation: false;
  readonly paddingLogicalPixels: 4;
  readonly extrusionLogicalPixels: 4;
  readonly mipmaps: false;
}

export interface SpriteCoverageDefinition {
  readonly state: string;
  readonly directions: readonly SpriteDirection[];
  readonly frameCount: number;
  readonly playback: SpritePlayback;
  readonly reducedMotionFrame: number;
}

export interface SpriteAssetSetDefinition {
  readonly assetSetId: string;
  readonly family: SpriteFamily;
  readonly kind: SpriteKind;
  readonly atlasGroup: string;
  readonly logicalSize: readonly [number, number];
  readonly footprint: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly pivot: readonly [number, number];
  readonly trim: boolean;
  readonly edgeMode: SpriteEdgeMode;
  readonly coverage: readonly SpriteCoverageDefinition[];
}

export interface SpriteFrameEventDefinition {
  readonly eventId: string;
  readonly offsetMs: number;
}

export interface SpriteFrameSourceDefinition {
  readonly file: string;
  readonly sha256: string;
}

export interface SpriteFrameDefinition {
  readonly frameId: string;
  readonly assetSetId: string;
  readonly state: string;
  readonly direction: SpriteDirection;
  readonly index: number;
  readonly durationMs: number;
  readonly source: SpriteFrameSourceDefinition;
  readonly events: readonly SpriteFrameEventDefinition[];
}

export interface SpriteAuthoringManifest {
  readonly schemaVersion: 1;
  readonly sourceSetId: string;
  readonly atlasSetId: string;
  readonly status: "source-candidate";
  readonly sourceScale: number;
  readonly licenseRef: string;
  readonly provenanceRef: "provenance.md";
  readonly rendering: SpriteRenderingDefinition;
  readonly assetSets: readonly SpriteAssetSetDefinition[];
  readonly frames: readonly SpriteFrameDefinition[];
}

export interface ValidatedSpriteSourceFrame {
  readonly definition: SpriteFrameDefinition;
  readonly absolutePath: string;
  readonly bytes: Buffer;
}

export interface ValidatedSpriteSourceSet {
  readonly sourceRoot: string;
  readonly manifestPath: string;
  readonly manifestSha256: string;
  readonly manifest: SpriteAuthoringManifest;
  readonly frames: readonly ValidatedSpriteSourceFrame[];
}

