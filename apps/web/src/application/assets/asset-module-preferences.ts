import type {
  AssetModuleDensity,
  AssetModuleMode,
  AssetSavedView
} from "./asset-module-model";

export interface AssetModePreferences {
  readonly search: string;
  readonly savedView: AssetSavedView;
  readonly density: AssetModuleDensity;
  readonly sort: AssetModuleSort;
  readonly filterIds: readonly string[];
  readonly selectedKey: string | null;
  readonly scrollAnchorKey: string | null;
}

export type AssetModuleSort =
  | "default"
  | "name"
  | "inventory"
  | "network-holding"
  | "headquarters-delivery-rate"
  | "throughput"
  | "utilization";

export interface AssetModulePreferences {
  readonly version: 2;
  readonly mode: AssetModuleMode;
  readonly materials: AssetModePreferences;
  readonly productionLines: AssetModePreferences;
  readonly pinnedItemIds: readonly string[];
  readonly pinnedLineKeys: readonly string[];
}

type PersistedAssetModulePreferences =
  Omit<AssetModulePreferences, "version"> & { readonly version: 1 | 2 };

export const DEFAULT_ASSET_MODULE_PREFERENCES: AssetModulePreferences =
  Object.freeze({
    version: 2,
    mode: "materials",
    materials: Object.freeze({
      search: "",
      savedView: "all",
      density: "list",
      sort: "default",
      filterIds: Object.freeze([]),
      selectedKey: null,
      scrollAnchorKey: null
    }),
    productionLines: Object.freeze({
      search: "",
      savedView: "all",
      density: "list",
      sort: "default",
      filterIds: Object.freeze([]),
      selectedKey: null,
      scrollAnchorKey: null
    }),
    pinnedItemIds: Object.freeze([]),
    pinnedLineKeys: Object.freeze([])
  });

const STORAGE_KEY = "epoch-foundry.asset-module.preferences.v2";
const LEGACY_STORAGE_KEY = "epoch-foundry.asset-module.preferences.v1";

export function readAssetModulePreferences(
  storage: Pick<Storage, "getItem"> | null
): AssetModulePreferences {
  if (!storage) return DEFAULT_ASSET_MODULE_PREFERENCES;
  try {
    return parsePreferences(
      storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_STORAGE_KEY)
    );
  } catch {
    return DEFAULT_ASSET_MODULE_PREFERENCES;
  }
}

export function writeAssetModulePreferences(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
  preferences: AssetModulePreferences
): { readonly ok: boolean; readonly value: AssetModulePreferences } {
  if (!storage) return { ok: false, value: DEFAULT_ASSET_MODULE_PREFERENCES };
  try {
    const serialized = JSON.stringify(preferences);
    storage.setItem(STORAGE_KEY, serialized);
    if (storage.getItem(STORAGE_KEY) !== serialized) {
      return { ok: false, value: DEFAULT_ASSET_MODULE_PREFERENCES };
    }
    const value = readAssetModulePreferences(storage);
    return {
      ok: samePreferences(preferences, value),
      value
    };
  } catch {
    return { ok: false, value: DEFAULT_ASSET_MODULE_PREFERENCES };
  }
}

export function updateAssetModePreferences(
  preferences: AssetModulePreferences,
  mode: AssetModuleMode,
  update: Partial<AssetModePreferences>
): AssetModulePreferences {
  return {
    ...preferences,
    mode,
    [mode === "materials" ? "materials" : "productionLines"]: {
      ...(mode === "materials" ? preferences.materials : preferences.productionLines),
      ...update
    }
  };
}

export function togglePinnedAsset(
  preferences: AssetModulePreferences,
  kind: "material" | "production-line",
  key: string
): AssetModulePreferences {
  const field = kind === "material" ? "pinnedItemIds" : "pinnedLineKeys";
  const current = preferences[field];
  const next = current.includes(key)
    ? current.filter((candidate) => candidate !== key)
    : [...current, key].sort(asciiCompare);
  return { ...preferences, [field]: next };
}

function parsePreferences(serialized: string | null): AssetModulePreferences {
  if (!serialized) return DEFAULT_ASSET_MODULE_PREFERENCES;
  const value = JSON.parse(serialized) as Partial<PersistedAssetModulePreferences>;
  if ((value.version !== 1 && value.version !== 2) ||
    !isCompletePreferences(value)) {
    return DEFAULT_ASSET_MODULE_PREFERENCES;
  }
  const mode = value.mode === "production-lines" ? value.mode : "materials";
  const materials = parseMode(value.materials, true);
  return {
    version: 2,
    mode,
    materials: value.version === 1 && materials.sort === "name"
      ? { ...materials, sort: "default" }
      : materials,
    productionLines: parseMode(value.productionLines, false),
    pinnedItemIds: stringArray(value.pinnedItemIds),
    pinnedLineKeys: stringArray(value.pinnedLineKeys)
  };
}

function isCompletePreferences(
  value: Partial<PersistedAssetModulePreferences>
): value is PersistedAssetModulePreferences {
  return (value.mode === "materials" || value.mode === "production-lines") &&
    isModeObject(value.materials) && isModeObject(value.productionLines) &&
    Array.isArray(value.pinnedItemIds) && Array.isArray(value.pinnedLineKeys);
}

function isModeObject(value: unknown): value is AssetModePreferences {
  if (!value || typeof value !== "object") return false;
  const mode = value as Partial<AssetModePreferences>;
  return typeof mode.search === "string" && isSavedView(mode.savedView) &&
    (mode.density === "list" || mode.density === "grid") &&
    isSort(mode.sort) && Array.isArray(mode.filterIds) &&
    (mode.selectedKey === null || typeof mode.selectedKey === "string") &&
    (mode.scrollAnchorKey === null || typeof mode.scrollAnchorKey === "string");
}

function samePreferences(
  left: AssetModulePreferences,
  right: AssetModulePreferences
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function parseMode(value: unknown, gridAllowed: boolean): AssetModePreferences {
  const candidate = value && typeof value === "object"
    ? value as Partial<AssetModePreferences> : {};
  const density = candidate.density === "grid" && gridAllowed ? "grid" : "list";
  return {
    search: typeof candidate.search === "string" ? candidate.search : "",
    savedView: isSavedView(candidate.savedView) ? candidate.savedView : "all",
    density,
    sort: isSort(candidate.sort) ? candidate.sort : "default",
    filterIds: stringArray(candidate.filterIds),
    selectedKey: nullableString(candidate.selectedKey),
    scrollAnchorKey: nullableString(candidate.scrollAnchorKey)
  };
}

function isSort(value: unknown): value is AssetModuleSort {
  return value === "default" || value === "name" ||
    value === "inventory" ||
    value === "network-holding" ||
    value === "headquarters-delivery-rate" || value === "throughput" ||
    value === "utilization";
}

function isSavedView(value: unknown): value is AssetSavedView {
  return value === "all" || value === "shortage" || value === "stopped" ||
    value === "new" || value === "blocked" || value === "low-efficiency" ||
    value === "pinned";
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function stringArray(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((entry): entry is string =>
    typeof entry === "string"))].sort(asciiCompare);
}

function asciiCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
