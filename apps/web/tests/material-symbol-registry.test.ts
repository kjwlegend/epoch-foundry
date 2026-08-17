import { describe, expect, it } from "vitest";
import { diagnosticStatusAssetId } from "../src/ui/building-inspector/DiagnosticSummary";
import {
  MATERIAL_SYMBOL_REGISTRY,
  materialSymbolDescriptor
} from "../src/ui/material-symbols/material-symbol-registry";
import {
  MATERIAL_SYMBOL_ITEM_IDS,
  materialCategorySymbolAssetId,
  materialGroupSymbolAssetId,
  materialItemIconAssetId,
  materialToolActionAssetId
} from "../src/ui/material-symbols/material-symbol-ids";

const CATEGORIES = [
  "build-category.gathering",
  "build-category.logistics",
  "build-category.production",
  "build-category.facilities"
] as const;

const GROUPS = [
  "build-group.gathering.general",
  "build-group.gathering.forestry",
  "build-group.gathering.surface-mining",
  "build-group.logistics.transport",
  "build-group.logistics.distribution",
  "build-group.logistics.storage",
  "build-group.production.conversion",
  "build-group.production.assembly",
  "build-group.facilities.region",
  "build-group.facilities.recycling"
] as const;

describe("material symbol generated registry", () => {
  it("loads all 55 stable mappings from 45 generated SVG files", () => {
    const descriptors = [...MATERIAL_SYMBOL_REGISTRY.assets.values()];
    expect(MATERIAL_SYMBOL_REGISTRY.runtimeApproved).toBe(false);
    expect(descriptors).toHaveLength(55);
    expect(new Set(descriptors.map(({ stableId }) => stableId)).size).toBe(55);
    expect(new Set(descriptors.map(({ file }) => file)).size).toBe(45);
    expect(descriptors.every(({ url }) => url.length > 0)).toBe(true);
  });

  it("maps ten item icon IDs while preserving independent world records", () => {
    expect(MATERIAL_SYMBOL_ITEM_IDS).toHaveLength(10);
    for (const itemId of MATERIAL_SYMBOL_ITEM_IDS) {
      const iconId = materialItemIconAssetId(itemId);
      expect(iconId).toBe(`asset.${itemId}.icon`);
      const icon = materialSymbolDescriptor(iconId ?? "");
      const world = materialSymbolDescriptor(`asset.${itemId}.world`);
      expect(icon?.contentId).toBe(itemId);
      expect(world?.contentId).toBe(itemId);
      expect(icon?.role).toBe("icon");
      expect(world?.role).toBe("world");
      expect(icon?.file).toBe(world?.file);
      expect(icon?.outputSha256).toBe(world?.outputSha256);
    }
    expect(materialItemIconAssetId("item.future")).toBeNull();
  });

  it("maps every production category, group, tool action, and technology state", () => {
    const categoryAssets = CATEGORIES.map(materialCategorySymbolAssetId);
    const groupAssets = GROUPS.map(materialGroupSymbolAssetId);
    const toolAssets = [
      materialToolActionAssetId("place"),
      materialToolActionAssetId("rotate"),
      materialToolActionAssetId("reclaim"),
      materialToolActionAssetId("zoom"),
      materialToolActionAssetId("return-to-core")
    ];
    const techAssets = [
      "asset.ui.tech.node",
      "asset.ui.tech.prerequisite",
      "asset.ui.tech.cost",
      "asset.ui.tech.locked",
      "asset.ui.tech.completed"
    ];
    expect(categoryAssets.every((id) => id && materialSymbolDescriptor(id))).toBe(true);
    expect(groupAssets.every((id) => id && materialSymbolDescriptor(id))).toBe(true);
    expect(toolAssets.every((id) => materialSymbolDescriptor(id))).toBe(true);
    expect(techAssets.every((id) => materialSymbolDescriptor(id))).toBe(true);
    expect(new Set([...categoryAssets, ...groupAssets])).toHaveProperty("size", 14);
    expect(materialCategorySymbolAssetId("build-category.future")).toBeNull();
    expect(materialGroupSymbolAssetId("build-group.future")).toBeNull();
    expect(materialSymbolDescriptor("asset.missing")).toBeNull();
  });

  it("routes diagnostic causes to generated status or port symbols and keeps active fallback states", () => {
    expect(diagnosticStatusAssetId({ state: "waiting-input", reason: null })).toBe("asset.status.starved");
    expect(diagnosticStatusAssetId({ state: "blocked-output", reason: "target-full" })).toBe("asset.status.blocked");
    expect(diagnosticStatusAssetId({ state: "invalid-input", reason: "unsupported-item" })).toBe("asset.status.wrong-input");
    expect(diagnosticStatusAssetId({ state: "invalid-input", reason: "wrong-input-side" })).toBe("asset.port.reversed");
    expect(diagnosticStatusAssetId({ state: "ready-to-output", reason: null })).toBe("asset.status.completed");
    expect(diagnosticStatusAssetId({ state: "processing", reason: null })).toBeNull();
  });
});
