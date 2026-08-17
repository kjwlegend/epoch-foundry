export type UiShellEvidenceVariant = "atlas-v1" | "atlas-v2";

export interface UiShellCapturePolicy {
  readonly variant: UiShellEvidenceVariant;
  readonly candidateQuery: string;
  readonly loomBeamHeight: 64 | 94;
  readonly requiredAssetIds: readonly string[];
  readonly sceneAssetIds: Readonly<Record<CaptureScene, string>>;
}

export function createUiShellCapturePolicy(
  requestedVariant: string | undefined
): UiShellCapturePolicy {
  const variant = requestedVariant ?? "atlas-v1";
  if (variant !== "atlas-v1" && variant !== "atlas-v2") {
    throw new Error(`Unsupported UI shell evidence variant: ${variant}`);
  }
  if (variant === "atlas-v2") {
    return {
      variant,
      candidateQuery: "/?visual-qa=1&ui-shell=atlas-v2",
      loomBeamHeight: 94,
      requiredAssetIds: ["ui.frame.panel-docked", "ui.frame.modal"],
      sceneAssetIds: {
        pause: "ui.frame.modal",
        catalog: "ui.frame.panel-docked",
        settings: "ui.frame.modal"
      }
    };
  }
  return {
    variant,
    candidateQuery: "/?visual-qa=1&ui-shell=atlas-v1",
    loomBeamHeight: 64,
    requiredAssetIds: [
      "ui.frame.loom-beam",
      "ui.frame.panel-docked",
      "ui.frame.panel-floating",
      "ui.frame.toast",
      "ui.frame.modal"
    ],
    sceneAssetIds: {
      pause: "ui.frame.loom-beam",
      catalog: "ui.frame.panel-docked",
      settings: "ui.frame.modal"
    }
  };
}

export const UI_SHELL_CAPTURE_POLICY = createUiShellCapturePolicy(undefined);
export const UI_SHELL_CAPTURE_QUERY =
  UI_SHELL_CAPTURE_POLICY.candidateQuery;
export const UI_SHELL_CAPTURE_FIXTURE_ID = "factory" as const;
export const UI_SHELL_ATLAS_REQUEST_MARKER = "fullscreen-ui-shell-v1@";
export const UI_SHELL_REQUIRED_ASSET_IDS =
  UI_SHELL_CAPTURE_POLICY.requiredAssetIds;

export type CaptureScene = "pause" | "catalog" | "settings";

export interface CaptureDefinition {
  readonly id: string;
  readonly scene: CaptureScene;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly deviceScaleFactor: number;
  readonly screen?: { readonly width: number; readonly height: number };
  readonly contrast?: "more";
  readonly requireAllSurfaces: boolean;
  readonly scrollToEnd?: boolean;
  readonly focusWorkbench?: boolean;
  readonly focusCatalogEnd?: boolean;
}

export interface CaptureInteractionMetrics {
  readonly activeElement: {
    readonly id: string;
    readonly tagName: string;
  };
  readonly outline: {
    readonly style: string;
    readonly width: number;
    readonly color: string;
  };
  readonly catalog?: {
    readonly panelBottom: number;
    readonly dockTop: number;
    readonly safeGap: number;
    readonly lastItemInsideScrollport: boolean;
  };
  readonly settings?: {
    readonly measuredTargetCount: number;
    readonly minimumTargetWidth: number;
    readonly minimumTargetHeight: number;
  };
}

export interface CaptureRecord {
  readonly id: string;
  readonly file: string;
  readonly sha256: string;
  readonly scene: CaptureScene;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly deviceScaleFactor: number;
  readonly physicalPixels: { readonly width: number; readonly height: number };
  readonly atlasState: string;
  readonly loomBeamHeight: number;
  readonly visibleAssetIds: readonly string[];
  readonly atlasRequests: readonly string[];
  readonly scrollPosition: "top" | "end";
  readonly interactionMetrics?: CaptureInteractionMetrics;
}

export const UI_SHELL_CAPTURE_DEFINITIONS: readonly CaptureDefinition[] = [
  ...definitionsForViewport("1440x900", { width: 1_440, height: 900 }),
  ...definitionsForViewport("1920x1080", { width: 1_920, height: 1_080 }),
  {
    id: "high-contrast--1440x900--pause",
    scene: "pause",
    viewport: { width: 1_440, height: 900 },
    deviceScaleFactor: 1,
    contrast: "more",
    requireAllSurfaces: false
  },
  {
    id: "zoom-200-equivalent--1920x1080--catalog-focused-end",
    scene: "catalog",
    viewport: { width: 960, height: 540 },
    screen: { width: 1_920, height: 1_080 },
    deviceScaleFactor: 2,
    requireAllSurfaces: false,
    focusCatalogEnd: true
  },
  {
    id: "zoom-200-equivalent--1920x1080--settings",
    scene: "settings",
    viewport: { width: 960, height: 540 },
    screen: { width: 1_920, height: 1_080 },
    deviceScaleFactor: 2,
    requireAllSurfaces: false
  },
  {
    id: "zoom-200-equivalent--1920x1080--settings-focus",
    scene: "settings",
    viewport: { width: 960, height: 540 },
    screen: { width: 1_920, height: 1_080 },
    deviceScaleFactor: 2,
    requireAllSurfaces: false,
    focusWorkbench: true
  },
  {
    id: "zoom-200-equivalent--1920x1080--settings-end",
    scene: "settings",
    viewport: { width: 960, height: 540 },
    screen: { width: 1_920, height: 1_080 },
    deviceScaleFactor: 2,
    requireAllSurfaces: false,
    scrollToEnd: true
  }
];

function definitionsForViewport(
  label: string,
  viewport: { readonly width: number; readonly height: number }
): readonly CaptureDefinition[] {
  return (["pause", "catalog", "settings"] as const).map((scene) => ({
    id: `${label}--${scene}`,
    scene,
    viewport,
    deviceScaleFactor: 1,
    requireAllSurfaces: scene === "pause"
  }));
}
