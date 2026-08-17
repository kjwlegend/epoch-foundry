export const UI_SHELL_AB_ROUND =
  "r-ui-shell-atlas-u4-ab-diagnostic-pre-fix";
export const UI_SHELL_AB_FIXTURE_ID = "factory" as const;
export const UI_SHELL_AB_VARIANT = "desktop-zoom-100";
export const UI_SHELL_AB_BASELINE_QUERY = "/?visual-qa=1";
export const UI_SHELL_AB_CANDIDATE_QUERY =
  "/?visual-qa=1&ui-shell=atlas-v1";
export const UI_SHELL_AB_ATLAS_MARKER =
  "fullscreen-ui-shell-v1@";

export type UiShellAbMode = "baseline" | "candidate";
export type UiShellAbScene = "pause" | "catalog" | "settings";

export interface UiShellAbDefinition {
  readonly id: string;
  readonly filename: string;
  readonly scene: UiShellAbScene;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
}

export interface UiShellAbCaptureRecord {
  readonly id: string;
  readonly mode: UiShellAbMode;
  readonly file: string;
  readonly sha256: string;
  readonly scene: UiShellAbScene;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly physicalPixels: {
    readonly width: number;
    readonly height: number;
  };
  readonly atlasState: "absent" | "ready";
  readonly loomBeamHeight: number;
  readonly visibleAssetIds: readonly string[];
  readonly atlasRequests: readonly string[];
  readonly frameHashStable: true;
  readonly reproducibility?: {
    readonly samples: number;
    readonly uniqueHashes: readonly string[];
    readonly selection: "lowest-sha256";
  };
}

export const UI_SHELL_AB_DEFINITIONS: readonly UiShellAbDefinition[] = [
  ...definitionsForViewport("1440x900", {
    width: 1_440,
    height: 900
  }),
  ...definitionsForViewport("1920x1080", {
    width: 1_920,
    height: 1_080
  })
];

function definitionsForViewport(
  label: string,
  viewport: { readonly width: number; readonly height: number }
): readonly UiShellAbDefinition[] {
  return (["pause", "catalog", "settings"] as const).map((scene) => {
    const id = `${label}--${scene}`;
    return {
      id,
      filename: `${id}--${UI_SHELL_AB_VARIANT}.png`,
      scene,
      viewport
    };
  });
}
