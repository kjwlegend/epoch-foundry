import { Cache, type Texture } from "pixi.js";
import type { CurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import type { V5ConveyorRuntimeAssetSet } from "./v5-conveyor-runtime-manifest";
import type { V5PalisadeFenceRuntimeAssetSet } from "./v5-palisade-fence-runtime-manifest";
import type { V5FireseedLightingEffectsAssetSet } from "./v5-fireseed-lighting-effects-manifest";
import type { V5HeadquartersInputGateAsset } from "./v5-headquarters-input-gate-manifest";
import type { V5RuntimeVisualAssetSet } from "./v5-runtime-visual-manifest";

export interface WorldRendererTextureRoots {
  readonly visualLibrary: V5RuntimeVisualAssetSet;
  readonly conveyors: V5ConveyorRuntimeAssetSet;
  readonly palisadeFences: V5PalisadeFenceRuntimeAssetSet;
  readonly headquartersGate: V5HeadquartersInputGateAsset;
  readonly currentPlayer: CurrentPlayerVisualAssets;
  readonly lighting: V5FireseedLightingEffectsAssetSet | null;
}

/** Releases frame textures, decoded sources, Pixi cache entries and Blob URLs. */
export function disposeWorldRendererTextureRoots(
  roots: WorldRendererTextureRoots
): void {
  disposeWorldRendererTextures(collectTextures(roots));
}

/**
 * Best-effort teardown used by the renderer bundle and focused lifecycle tests.
 * One malformed cache entry must not prevent the remaining GPU/Blob resources
 * from being released.
 */
export function disposeWorldRendererTextures(
  textures: Iterable<Texture>
): void {
  const uniqueTextures = new Set(textures);
  const sources = new Set<Texture["source"]>();
  for (const texture of uniqueTextures) sources.add(texture.source);
  for (const texture of uniqueTextures) {
    try {
      if (!texture.destroyed) texture.destroy(false);
    } catch {
      // Continue releasing the remaining renderer-owned resources.
    }
  }
  for (const source of sources) {
    const label = source.label;
    if (label) {
      try {
        Cache.remove(label);
      } catch {
        // The source may already have been evicted by Pixi.
      }
      if (label.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(label);
        } catch {
          // URL teardown is best effort in non-browser test environments.
        }
      }
    }
    try {
      if (!source.destroyed) source.destroy();
    } catch {
      // Renderer.destroy() must remain idempotent even for a bad source.
    }
  }
}

function collectTextures(roots: WorldRendererTextureRoots): Set<Texture> {
  const textures = new Set<Texture>();
  const add = (texture: Texture | null | undefined): void => {
    if (texture) textures.add(texture);
  };
  for (const asset of roots.visualLibrary.assets.values()) add(asset.texture);
  for (const asset of roots.conveyors.assetsByStableId.values()) add(asset.texture);
  for (const asset of roots.palisadeFences.assetsByStableId.values()) add(asset.texture);
  add(roots.headquartersGate.texture);
  for (const visual of roots.currentPlayer.resourceNodes.values()) {
    add(visual.body.texture);
    add(visual.contactShadow.texture);
  }
  for (const visual of roots.currentPlayer.nodeIconsByResourceNodeId.values()) add(visual.texture);
  for (const visual of roots.currentPlayer.smallIconsByAssetId.values()) add(visual.texture);
  for (const visual of roots.currentPlayer.worldItemsByItemId.values()) add(visual.texture);
  for (const visual of roots.currentPlayer.buildingsById.values()) {
    add(visual.body.texture);
    add(visual.contactShadow.texture);
    add(visual.emissive?.texture);
  }
  for (const visual of roots.currentPlayer.buildingCompactIconsByBuildingId.values()) add(visual.texture);
  for (const profile of roots.lighting?.profiles.values() ?? []) {
    add(profile.identity);
    add(profile.contactShadow);
    add(profile.emissiveMask);
    add(profile.localLightMask);
    for (const texture of profile.flameFrames) add(texture);
  }
  return textures;
}
