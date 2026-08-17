import { CONTENT_CATALOG } from "@fluxloom/content";
import type { ItemId } from "@fluxloom/sim";
import type { Texture } from "pixi.js";
import type {
  MaterialItemWorldAssetId,
  MaterialItemWorldDescriptor
} from "./material-item-assets";
import type { CurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import {
  v5VisualAssetKey,
  type V5RuntimeVisualAssetSet
} from "./v5-runtime-visual-manifest";

export interface MaterialItemWorldAsset extends MaterialItemWorldDescriptor {
  readonly texture: Texture;
}

export interface MaterialItemWorldAssetSet {
  readonly candidateId: "v5-current-player-visuals-v1" | "material-symbols-completion-v1";
  readonly candidate: boolean;
  readonly runtimeApproved: boolean;
  readonly assetsByItemId: ReadonlyMap<ItemId, MaterialItemWorldAsset>;
  readonly assetsById: ReadonlyMap<MaterialItemWorldAssetId, MaterialItemWorldAsset>;
}

/**
 * Cargo consumes only dedicated world-item frames whose exact IDs are also
 * present in root-public Content. HUD/Asset compact icons remain a separate
 * role; no node body or UI icon is scaled into cargo.
 */
export function createPublishedMaterialItemWorldAssets(
  currentVisuals: CurrentPlayerVisualAssets,
  visualLibrary: V5RuntimeVisualAssetSet
): MaterialItemWorldAssetSet | null {
  const contentItemsById = new Map(
    CONTENT_CATALOG.items.map((item) => [item.id, item] as const)
  );
  const assets: MaterialItemWorldAsset[] = [
    ...currentVisuals.worldItemsByItemId.values()
  ].flatMap((visual) => {
    const item = contentItemsById.get(visual.itemId);
    if (!item || item.worldAssetId !== visual.assetId) return [];
    return [{
      assetId: visual.assetId as MaterialItemWorldAssetId,
      itemId: visual.itemId,
      file: currentVisuals.registryId,
      url: "",
      sourceSha256: "",
      outputSha256: "",
      logicalSize: [22, 22] as const,
      anchor: [0.5, 0.5] as const,
      texture: visual.texture
    }];
  });
  const coveredItems = new Set(assets.map(({ itemId }) => itemId));
  for (const item of CONTENT_CATALOG.items) {
    if (coveredItems.has(item.id)) continue;
    if (!item.worldAssetId) return null;
    const texture = visualLibrary.assets.get(v5VisualAssetKey(
      item.worldAssetId,
      "world",
      "body"
    ));
    if (!texture) return null;
    assets.push({
      assetId: item.worldAssetId as MaterialItemWorldAssetId,
      itemId: item.id,
      file: visualLibrary.manifest.manifestId,
      url: "",
      sourceSha256: "",
      outputSha256: "",
      logicalSize: [22, 22],
      anchor: [0.5, 0.5],
      texture: texture.texture
    });
    coveredItems.add(item.id);
  }
  if (assets.length !== CONTENT_CATALOG.items.length) return null;
  return {
    candidateId: "v5-current-player-visuals-v1",
    candidate: false,
    runtimeApproved: true,
    assetsByItemId: new Map(assets.map((asset) => [asset.itemId, asset])),
    assetsById: new Map(assets.map((asset) => [asset.assetId, asset]))
  };
}
