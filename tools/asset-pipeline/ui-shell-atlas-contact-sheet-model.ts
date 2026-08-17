export type UiShellQaBackground =
  | "transparent"
  | "deep"
  | "light"
  | "checker"
  | "world";

export interface UiShellQaInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface UiShellQaDensityFrame {
  readonly atlasDensity: 1 | 2;
  readonly sourceRect: readonly [number, number, number, number];
  readonly slicePixels?: UiShellQaInsets;
  readonly safePaddingPixels?: UiShellQaInsets;
}

export interface UiShellQaAsset {
  readonly assetId: string;
  readonly kind: "frame" | "fill" | "ornament";
  readonly logicalSize: readonly [number, number];
  readonly policy: {
    readonly centerMode?: "tile" | "tile-x-stretch-y" | "stretch";
    readonly scalingPolicy?:
      | "tile"
      | "fixed"
      | "fixed-capped"
      | "stretch-x-fixed-y";
    readonly slice?: UiShellQaInsets;
    readonly safePadding?: UiShellQaInsets;
    readonly minimumSize?: readonly [number, number];
    readonly maximumHeight?: number;
  };
  readonly densityFrames: Readonly<
    Record<"1x" | "2x", UiShellQaDensityFrame>
  >;
}

export interface UiShellQaManifest {
  readonly status: string;
  readonly runtimeApproved: boolean;
  readonly atlases: readonly {
    readonly density: 1 | 2;
    readonly file: string;
    readonly outputPixels: readonly [number, number];
    readonly decodedGpuBytes: number;
    readonly downloadBytes: number;
    readonly sha256: string;
  }[];
  readonly assets: readonly UiShellQaAsset[];
}

export interface UiShellQaCase {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly valid: boolean;
  readonly note?: string;
}

export const UI_SHELL_QA_BACKGROUNDS: readonly UiShellQaBackground[] = [
  "deep",
  "light",
  "checker",
  "world"
];

export function uiShellQaCases(
  asset: UiShellQaAsset
): readonly UiShellQaCase[] {
  const [sourceWidth, sourceHeight] = asset.logicalSize;
  if (asset.kind === "frame") {
    const [minimumWidth, minimumHeight] =
      asset.policy.minimumSize ?? asset.logicalSize;
    if (asset.assetId === "ui.frame.loom-beam") {
      return [
        { id: "original", width: sourceWidth, height: sourceHeight, valid: true },
        { id: "minimum", width: minimumWidth, height: minimumHeight, valid: true },
        { id: "medium", width: 640, height: 64, valid: true },
        { id: "extreme-wide", width: 1024, height: 64, valid: true },
        { id: "odd", width: 321, height: 64, valid: true },
        {
          id: "invalid-height",
          width: 320,
          height: 65,
          valid: false,
          note: "maximumHeight=64 must reject this target"
        }
      ];
    }
    return [
      { id: "original", width: sourceWidth, height: sourceHeight, valid: true },
      { id: "minimum", width: minimumWidth, height: minimumHeight, valid: true },
      {
        id: "extreme-wide",
        width: 1024,
        height: Math.max(sourceHeight, minimumHeight),
        valid: true
      },
      {
        id: "extreme-high",
        width: Math.max(sourceWidth, minimumWidth),
        height: 768,
        valid: true
      },
      { id: "odd-317x173", width: 317, height: 173, valid: true }
    ];
  }
  if (asset.policy.scalingPolicy === "tile") {
    return [
      {
        id: "tile-3x3",
        width: sourceWidth * 3,
        height: sourceHeight * 3,
        valid: true
      }
    ];
  }
  if (asset.policy.scalingPolicy === "stretch-x-fixed-y") {
    return [
      {
        id: "stretch-3x",
        width: sourceWidth * 3,
        height: sourceHeight,
        valid: true
      }
    ];
  }
  return [
    { id: "fixed", width: sourceWidth, height: sourceHeight, valid: true }
  ];
}

export function assertUiShellQaManifest(
  value: unknown
): asserts value is UiShellQaManifest {
  if (!value || typeof value !== "object") {
    throw new Error("UI shell QA manifest must be an object");
  }
  const manifest = value as Partial<UiShellQaManifest>;
  if (
    manifest.status !== "static-candidate-u2" ||
    manifest.runtimeApproved !== false ||
    !Array.isArray(manifest.assets) ||
    manifest.assets.length !== 15 ||
    !Array.isArray(manifest.atlases) ||
    manifest.atlases.length !== 2
  ) {
    throw new Error("UI shell QA manifest is not the expected U2 candidate");
  }
}
