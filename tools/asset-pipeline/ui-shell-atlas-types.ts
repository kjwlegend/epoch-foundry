import type {
  UiShellFillSourceDefinition,
  UiShellFrameSourceDefinition,
  UiShellOrnamentSourceDefinition
} from "./ui-shell-source-spec";

export type UiShellAssetKind = "frame" | "fill" | "ornament";
export type UiShellDensity = 1 | 2;

export interface UiShellSourceFileRecord {
  readonly assetId: string;
  readonly file: string;
  readonly sha256: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
}

export interface UiShellExportSpec {
  readonly schemaVersion: number;
  readonly sourceSetId: string;
  readonly sourceScale: number;
  readonly colorSpace: string;
  readonly alphaMode: string;
  readonly sourceRenderer: {
    readonly kind: string;
    readonly testedVersion: string;
    readonly fallbackPolicy: string;
    readonly rejectedRenderer: string;
  };
  readonly alphaCleanRequiredAfterRasterization: boolean;
  readonly runtimeApproved: boolean;
  readonly licenseRef: string;
  readonly frames: readonly UiShellFrameSourceDefinition[];
  readonly fills: readonly UiShellFillSourceDefinition[];
  readonly ornaments: readonly UiShellOrnamentSourceDefinition[];
  readonly sourceFiles: readonly UiShellSourceFileRecord[];
}

export type UiShellSourceDefinition =
  | ({ readonly kind: "frame" } & UiShellFrameSourceDefinition)
  | ({ readonly kind: "fill" } & UiShellFillSourceDefinition)
  | ({ readonly kind: "ornament" } & UiShellOrnamentSourceDefinition);

export interface ValidatedUiShellSourceAsset {
  readonly definition: UiShellSourceDefinition;
  readonly source: UiShellSourceFileRecord;
  readonly bytes: Buffer;
}

export interface ValidatedUiShellSourceSet {
  readonly sourceRoot: string;
  readonly exportSpecPath: string;
  readonly exportSpecSha256: string;
  readonly qaReportPath: string;
  readonly qaReportSha256: string;
  readonly qaDecisionsPath: string;
  readonly qaDecisionsSha256: string;
  readonly spec: UiShellExportSpec;
  readonly assets: readonly ValidatedUiShellSourceAsset[];
}

export interface UiShellRaster {
  readonly assetId: string;
  readonly density: UiShellDensity;
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly alphaZeroPixelsCleaned: number;
}

export interface UiShellAtlasFrame {
  readonly assetId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PackedUiShellAtlas {
  readonly density: UiShellDensity;
  readonly width: number;
  readonly height: number;
  readonly padding: number;
  readonly extrusion: number;
  readonly rgba: Uint8Array;
  readonly frames: readonly UiShellAtlasFrame[];
}

export interface UiShellAtlasBuildResult {
  readonly outputRoot: string;
  readonly manifestPath: string;
  readonly assetCount: number;
  readonly rendererVersion: string;
  readonly atlasSha256: Readonly<Record<"1x" | "2x", string>>;
}
