import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASSET_MODULE_PREFERENCES,
  readAssetModulePreferences,
  updateAssetModePreferences,
  writeAssetModulePreferences
} from "../src/application/assets/asset-module-preferences";

describe("asset module preferences", () => {
  it("rejects malformed, partial, and future versions", () => {
    for (const serialized of [
      "{",
      JSON.stringify({ version: 2 }),
      JSON.stringify({ version: 1, mode: "materials" })
    ]) {
      expect(readAssetModulePreferences({ getItem: () => serialized }))
        .toBe(DEFAULT_ASSET_MODULE_PREFERENCES);
    }
  });

  it("writes v2 independently and validates a readback", () => {
    let serialized: string | null = null;
    const storage = {
      getItem: () => serialized,
      setItem: (_key: string, value: string) => { serialized = value; }
    };
    const result = writeAssetModulePreferences(storage,
      DEFAULT_ASSET_MODULE_PREFERENCES);
    expect(result).toEqual({
      ok: true,
      value: DEFAULT_ASSET_MODULE_PREFERENCES
    });
    expect(JSON.parse(serialized ?? "null").version).toBe(2);
  });

  it("migrates the v1 name default to era catalog order without losing pins", () => {
    const legacy = {
      ...DEFAULT_ASSET_MODULE_PREFERENCES,
      version: 1,
      materials: { ...DEFAULT_ASSET_MODULE_PREFERENCES.materials, sort: "name" },
      pinnedItemIds: ["item.wood"]
    };
    const preferences = readAssetModulePreferences({
      getItem: () => JSON.stringify(legacy)
    });
    expect(preferences.version).toBe(2);
    expect(preferences.materials.sort).toBe("default");
    expect(preferences.pinnedItemIds).toEqual(["item.wood"]);
  });

  it("fails a readback that storage did not persist", () => {
    const result = writeAssetModulePreferences({
      getItem: () => null,
      setItem: () => undefined
    }, DEFAULT_ASSET_MODULE_PREFERENCES);
    expect(result.ok).toBe(false);
  });

  it("persists current-inventory sorting for the materials view", () => {
    const preferences = updateAssetModePreferences(
      DEFAULT_ASSET_MODULE_PREFERENCES,
      "materials",
      { sort: "inventory" }
    );
    const serialized = JSON.stringify(preferences);
    expect(readAssetModulePreferences({ getItem: () => serialized })
      .materials.sort).toBe("inventory");
  });
});
