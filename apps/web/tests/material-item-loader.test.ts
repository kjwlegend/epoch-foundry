import { CONTENT_CATALOG } from "@fluxloom/content";
import { Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  createPublishedMaterialItemWorldAssets
} from "../src/presentation/renderer/material-item-loader";
import {
  CURRENT_STARSEED_ITEM_IDS,
  HOLD_STARSEED_ITEM_IDS
} from "../src/application/assets/current-player-visual-registry";
import type {
  CurrentPlayerVisualAssets
} from "../src/presentation/renderer/v5-current-player-visuals";
import type {
  V5RuntimeVisualAssetSet
} from "../src/presentation/renderer/v5-runtime-visual-manifest";

describe("published material item authority", () => {
  it("covers every root-public item including Starseed CURRENT and excludes HOLD", () => {
    const currentWorldItems = new Map(CONTENT_CATALOG.items
      .filter((item) => typeof item.worldAssetId === "string")
      .map((item) => [
      item.id,
      {
        assetId: item.worldAssetId!,
        itemId: item.id,
        texture: Texture.WHITE,
        logicalSize: [32, 32] as const
      }
    ]));
    const currentVisuals = {
      registryId: "v5-current-player-visuals-v1",
      worldItemsByItemId: currentWorldItems
    } as unknown as CurrentPlayerVisualAssets;
    const result = createPublishedMaterialItemWorldAssets(
      currentVisuals,
      { assets: new Map() } as unknown as V5RuntimeVisualAssetSet
    );

    expect(result).not.toBeNull();
    expect(result?.assetsByItemId.size).toBe(CONTENT_CATALOG.items.length);
    for (const item of CONTENT_CATALOG.items) {
      expect(result?.assetsByItemId.has(item.id)).toBe(true);
    }
    for (const itemId of CURRENT_STARSEED_ITEM_IDS) {
      expect(result?.assetsByItemId.has(itemId as never)).toBe(true);
    }
    for (const itemId of HOLD_STARSEED_ITEM_IDS) {
      expect(result?.assetsByItemId.has(itemId as never)).toBe(false);
    }
  });
});
