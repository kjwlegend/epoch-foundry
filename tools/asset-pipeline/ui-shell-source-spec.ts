export const UI_SHELL_SOURCE_SCALE = 4;

export interface UiShellInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface UiShellFrameSourceDefinition {
  readonly assetId: string;
  readonly fileStem: string;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly slice: UiShellInsets;
  readonly safePadding: UiShellInsets;
  readonly minimumWidth: number;
  readonly minimumHeight: number;
  readonly maximumHeight?: number;
  readonly centerMode: "stretch" | "tile" | "tile-x-stretch-y";
  readonly edgeAffinity?: "left";
  readonly mirrorForOppositeEdge?: boolean;
  readonly role:
    | "loom-beam"
    | "docked"
    | "floating"
    | "modal"
    | "toast"
    | "tooltip"
    | "control";
}

export interface UiShellFillSourceDefinition {
  readonly assetId: string;
  readonly fileStem: string;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly scalingPolicy: "tile" | "fixed-capped" | "stretch-x-fixed-y";
  readonly coverageLimitPercent?: number;
  readonly role:
    | "cast-iron"
    | "moss-steel"
    | "instrument-grid"
    | "brass-clamp"
    | "linen-inset"
    | "recessed-divider";
}

export interface UiShellOrnamentSourceDefinition {
  readonly assetId: string;
  readonly fileStem: string;
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly scalingPolicy: "fixed";
  readonly role: "loom-tensioner" | "loom-shuttle";
}

const insets = (
  top: number,
  right: number,
  bottom: number,
  left: number
): UiShellInsets => ({ top, right, bottom, left });

export const UI_SHELL_FRAME_SOURCES: readonly UiShellFrameSourceDefinition[] = [
  {
    assetId: "ui.frame.loom-beam",
    fileStem: "ui.frame.loom-beam.master",
    logicalWidth: 128,
    logicalHeight: 64,
    slice: insets(8, 24, 8, 24),
    safePadding: insets(10, 76, 10, 64),
    minimumWidth: 320,
    minimumHeight: 64,
    maximumHeight: 64,
    centerMode: "tile-x-stretch-y",
    role: "loom-beam"
  },
  {
    assetId: "ui.frame.panel-docked",
    fileStem: "ui.frame.panel-docked.master",
    logicalWidth: 96,
    logicalHeight: 96,
    slice: insets(16, 16, 16, 16),
    safePadding: insets(20, 20, 20, 20),
    minimumWidth: 160,
    minimumHeight: 120,
    centerMode: "tile",
    edgeAffinity: "left",
    mirrorForOppositeEdge: true,
    role: "docked"
  },
  {
    assetId: "ui.frame.panel-floating",
    fileStem: "ui.frame.panel-floating.master",
    logicalWidth: 96,
    logicalHeight: 96,
    slice: insets(18, 18, 18, 18),
    safePadding: insets(22, 22, 22, 22),
    minimumWidth: 200,
    minimumHeight: 96,
    centerMode: "tile",
    role: "floating"
  },
  {
    assetId: "ui.frame.modal",
    fileStem: "ui.frame.modal.master",
    logicalWidth: 128,
    logicalHeight: 128,
    slice: insets(24, 20, 20, 20),
    safePadding: insets(32, 28, 28, 28),
    minimumWidth: 480,
    minimumHeight: 240,
    centerMode: "tile",
    role: "modal"
  },
  {
    assetId: "ui.frame.toast",
    fileStem: "ui.frame.toast.master",
    logicalWidth: 96,
    logicalHeight: 64,
    slice: insets(12, 12, 12, 16),
    safePadding: insets(16, 16, 16, 22),
    minimumWidth: 260,
    minimumHeight: 56,
    centerMode: "tile",
    role: "toast"
  },
  {
    assetId: "ui.frame.tooltip",
    fileStem: "ui.frame.tooltip.master",
    logicalWidth: 64,
    logicalHeight: 64,
    slice: insets(10, 10, 10, 10),
    safePadding: insets(14, 14, 14, 14),
    minimumWidth: 120,
    minimumHeight: 40,
    centerMode: "tile",
    role: "tooltip"
  },
  {
    assetId: "ui.frame.control",
    fileStem: "ui.frame.control.master",
    logicalWidth: 64,
    logicalHeight: 48,
    slice: insets(10, 10, 10, 10),
    safePadding: insets(12, 14, 12, 14),
    minimumWidth: 44,
    minimumHeight: 44,
    centerMode: "stretch",
    role: "control"
  }
];

export const UI_SHELL_FILL_SOURCES: readonly UiShellFillSourceDefinition[] = [
  {
    assetId: "ui.fill.cast-iron",
    fileStem: "ui.fill.cast-iron.master",
    logicalWidth: 64,
    logicalHeight: 64,
    scalingPolicy: "tile",
    role: "cast-iron"
  },
  {
    assetId: "ui.fill.moss-steel",
    fileStem: "ui.fill.moss-steel.master",
    logicalWidth: 64,
    logicalHeight: 64,
    scalingPolicy: "tile",
    role: "moss-steel"
  },
  {
    assetId: "ui.fill.instrument-grid",
    fileStem: "ui.fill.instrument-grid.master",
    logicalWidth: 128,
    logicalHeight: 128,
    scalingPolicy: "tile",
    role: "instrument-grid"
  },
  {
    assetId: "ui.trim.brass-clamp",
    fileStem: "ui.trim.brass-clamp.master",
    logicalWidth: 64,
    logicalHeight: 16,
    scalingPolicy: "fixed-capped",
    coverageLimitPercent: 8,
    role: "brass-clamp"
  },
  {
    assetId: "ui.trim.linen-inset",
    fileStem: "ui.trim.linen-inset.master",
    logicalWidth: 64,
    logicalHeight: 64,
    scalingPolicy: "tile",
    role: "linen-inset"
  },
  {
    assetId: "ui.divider.recessed",
    fileStem: "ui.divider.recessed.master",
    logicalWidth: 64,
    logicalHeight: 8,
    scalingPolicy: "stretch-x-fixed-y",
    role: "recessed-divider"
  }
];

export const UI_SHELL_ORNAMENT_SOURCES: readonly UiShellOrnamentSourceDefinition[] = [
  {
    assetId: "ui.ornament.loom-tensioner",
    fileStem: "ui.ornament.loom-tensioner.master",
    logicalWidth: 56,
    logicalHeight: 48,
    scalingPolicy: "fixed",
    role: "loom-tensioner"
  },
  {
    assetId: "ui.ornament.loom-shuttle",
    fileStem: "ui.ornament.loom-shuttle.master",
    logicalWidth: 64,
    logicalHeight: 32,
    scalingPolicy: "fixed",
    role: "loom-shuttle"
  }
];

export const toSourcePixels = (logicalPixels: number): number =>
  logicalPixels * UI_SHELL_SOURCE_SCALE;
