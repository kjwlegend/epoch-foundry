export type Density = 1 | 2;
export type ExtrusionMode = "wrap" | "clamp";

export interface RgbImage {
  readonly width: number;
  readonly height: number;
  readonly rgb: Uint8Array;
}

export interface GrayImage {
  readonly width: number;
  readonly height: number;
  readonly gray: Uint8Array;
}

export interface SourceReference {
  readonly path: string;
  readonly sha256: string;
  readonly sourceRect: readonly [number, number, number, number];
}

export interface RgbAtlasRaster {
  readonly assetId: string;
  readonly kind: "material-bed" | "material-microtile";
  readonly materialId: string;
  readonly density: Density;
  readonly image: RgbImage;
  readonly source: SourceReference;
  readonly extrusionMode: "wrap";
  readonly anchor: readonly [0, 0];
}

export interface GrayAtlasRaster {
  readonly assetId: string;
  readonly kind: "transition-mask" | "edge-warp";
  readonly density: Density;
  readonly image: GrayImage;
  readonly source: SourceReference;
  readonly extrusionMode: ExtrusionMode;
  readonly anchor: readonly [0, 0];
}

export interface PackedFrame {
  readonly assetId: string;
  readonly kind: RgbAtlasRaster["kind"] | GrayAtlasRaster["kind"];
  readonly source: SourceReference;
  readonly sourceRect: readonly [number, number, number, number];
  readonly outerRect: readonly [number, number, number, number];
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [0, 0];
  readonly extrusionMode: ExtrusionMode;
  readonly pixelSha256: string;
}

export interface PackedRgbAtlas {
  readonly family: "materials";
  readonly density: Density;
  readonly width: number;
  readonly height: number;
  readonly channels: 3;
  readonly padding: number;
  readonly extrusion: number;
  readonly rgb: Uint8Array;
  readonly frames: readonly PackedFrame[];
  readonly bleedCheckedPixels: number;
}

export interface PackedGrayAtlas {
  readonly family: "masks";
  readonly density: Density;
  readonly width: number;
  readonly height: number;
  readonly channels: 1;
  readonly padding: number;
  readonly extrusion: number;
  readonly gray: Uint8Array;
  readonly frames: readonly PackedFrame[];
  readonly bleedCheckedPixels: number;
}

export interface MaterialSourceConfig {
  readonly materialId: string;
  readonly lineage: string;
  readonly sourceStatus: "independent-source-only-pass" | "mechanical-completion-candidate";
  readonly bedMaster: string;
  readonly microtileMaster: string;
  readonly ledger: string;
  readonly microtileWeight: number;
  readonly goldScatterRequiredForFullIdentity?: boolean;
}

export interface GraySourceConfig {
  readonly assetId: string;
  readonly kind: "transition-mask" | "edge-warp";
  readonly master: string;
  readonly ledger: string;
  readonly masterSize: readonly [number, number];
  readonly logicalSize: readonly [number, number];
  readonly extrusionMode: ExtrusionMode;
}
