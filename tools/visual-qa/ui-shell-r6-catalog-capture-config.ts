export const UI_SHELL_R6_CATALOG_PROFILE =
  "r5-r6-catalog-fixture-v1";
export const UI_SHELL_R6_CATALOG_FIXTURE_ID = "factory" as const;
export const UI_SHELL_R6_CATALOG_BLIND_VARIANT =
  "fullscreen-catalog-seven-scene-v1";
export const UI_SHELL_R6_CATALOG_CANDIDATE_QUERY =
  "/?visual-qa=1&ui-shell=atlas-v2";
export const UI_SHELL_R6_CATALOG_BASELINE_QUERY =
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r6=baseline";

export type UiShellR6CatalogMode = "baseline" | "candidate";
export type UiShellR6CatalogLevel =
  | "categories"
  | "groups"
  | "entries";

export interface UiShellR6CatalogDefinition {
  readonly id: string;
  readonly filename: string;
  readonly level: UiShellR6CatalogLevel;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly screen?: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: 1 | 2;
  readonly categoryId?: string;
  readonly groupId?: string;
  readonly scrollPosition: "top" | "end";
}

export interface UiShellR6CatalogScrollMetrics {
  readonly scrollTop: number;
  readonly clientHeight: number;
  readonly scrollHeight: number;
  readonly scrollable: boolean;
  readonly atEnd: boolean;
  readonly shellPresent: boolean;
  readonly cueVisible: boolean;
}

export interface UiShellR6CatalogCaptureRecord {
  readonly id: string;
  readonly mode: UiShellR6CatalogMode;
  readonly file: string;
  readonly sha256: string;
  readonly level: UiShellR6CatalogLevel;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: 1 | 2;
  readonly physicalPixels: {
    readonly width: number;
    readonly height: number;
  };
  readonly atlasState: "ready";
  readonly atlasVariant: "atlas-v2";
  readonly fixtureRole: "r5-atlas-v2" | "r6-atlas-v2";
  readonly r6PanelEnabled: boolean;
  readonly r6Token: "" | "1";
  readonly semanticGlyphsVisible: number;
  readonly legacyGlyphsVisible: number;
  readonly contentIds: readonly string[];
  readonly glyphTokens: readonly string[];
  readonly scroll: UiShellR6CatalogScrollMetrics;
  readonly visibleAssetIds: readonly string[];
  readonly atlasRequests: readonly string[];
  readonly frameHashStable: true;
  readonly reproducibility?: {
    readonly samples: 4;
    readonly uniqueHashes: readonly [string];
    readonly selection: "all-samples-exact";
  };
  readonly captureOrigin?: {
    readonly method: "immutable-baseline-byte-copy";
    readonly sourceRoundId: string;
    readonly sourceManifestSha256: string;
    readonly recapturedThisRound: false;
  };
}

const DESKTOP_VIEWPORT = { width: 1_440, height: 900 } as const;
const DENSITY_VIEWPORT = { width: 960, height: 540 } as const;
const DENSITY_SCREEN = { width: 1_920, height: 1_080 } as const;

export const UI_SHELL_R6_CATALOG_DEFINITIONS:
  readonly UiShellR6CatalogDefinition[] = [
    groups("gathering", "build-category.gathering"),
    groups("logistics", "build-category.logistics"),
    groups("production", "build-category.production"),
    groups("facilities", "build-category.facilities"),
    definition({
      id: "1440x900--entries-gathering-general",
      level: "entries",
      viewport: DESKTOP_VIEWPORT,
      deviceScaleFactor: 1,
      categoryId: "build-category.gathering",
      groupId: "build-group.gathering.general",
      scrollPosition: "top"
    }),
    densityCategories("top"),
    densityCategories("end")
  ];

function groups(
  label: string,
  categoryId: string
): UiShellR6CatalogDefinition {
  return definition({
    id: `1440x900--groups-${label}`,
    level: "groups",
    viewport: DESKTOP_VIEWPORT,
    deviceScaleFactor: 1,
    categoryId,
    scrollPosition: "top"
  });
}

function densityCategories(
  scrollPosition: "top" | "end"
): UiShellR6CatalogDefinition {
  return definition({
    id: `960x540-dpr2--categories-${scrollPosition}`,
    level: "categories",
    viewport: DENSITY_VIEWPORT,
    screen: DENSITY_SCREEN,
    deviceScaleFactor: 2,
    scrollPosition
  });
}

function definition(
  value: Omit<UiShellR6CatalogDefinition, "filename">
): UiShellR6CatalogDefinition {
  return {
    ...value,
    filename:
      `${value.id}--${UI_SHELL_R6_CATALOG_BLIND_VARIANT}.png`
  };
}
