export interface MachineExportAssetSpec {
  readonly id: string;
  readonly quadrant: number;
  readonly logicalSize: readonly [number, number];
  readonly outputPixels: readonly [number, number];
  readonly contentPixels: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly retainLargestComponent?: boolean;
}

export interface MachineExportSpec {
  readonly schemaVersion: 1;
  readonly source: string;
  readonly sourceGrid: {
    readonly columns: number;
    readonly rows: number;
  };
  readonly assets: readonly MachineExportAssetSpec[];
}

export interface SourceBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RenderedMachineAsset {
  readonly id: string;
  readonly logicalSize: readonly [number, number];
  readonly outputPixels: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly sourceBounds: SourceBounds;
  readonly pngBase64: string;
}

export interface MachineAtlasFrame {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RenderedMachineAtlas {
  readonly outputPixels: readonly [number, number];
  readonly padding: number;
  readonly edgeSafety: {
    readonly strategy: "untrimmed-transparent-guard";
    readonly transparentGuardPixels: number;
    readonly extrusionPixels: 0;
    readonly mipmaps: false;
  };
  readonly frames: readonly MachineAtlasFrame[];
  readonly pngBase64: string;
}
