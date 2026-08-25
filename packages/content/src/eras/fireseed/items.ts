import type { ItemDefinition } from "../../content-model";
import { CROSS_ERA_BASE_ITEMS } from "../../items/cross-era-base-items";

export const FIRESEED_ITEMS: readonly ItemDefinition[] = [
  {
    id: "item.wood",
    nameKey: "content.item.wood.name",
    descriptionKey: "content.item.wood.description",
    iconAssetId: "asset.item.wood.icon",
    worldAssetId: "asset.item.wood.world",
    silhouette: "log",
    tags: ["raw", "organic", "construction"]
  },
  {
    id: "item.fireseed.fiber-grass",
    nameKey: "content.item.fireseed.fiber-grass.name",
    descriptionKey: "content.item.fireseed.fiber-grass.description",
    iconAssetId: "asset.item.fireseed.fiber-grass.icon",
    worldAssetId: "asset.item.fireseed.fiber-grass.world",
    silhouette: "fiber",
    tags: ["raw", "organic", "fireseed"]
  },
  {
    id: "item.fireseed.river-clay",
    nameKey: "content.item.fireseed.river-clay.name",
    descriptionKey: "content.item.fireseed.river-clay.description",
    iconAssetId: "asset.item.fireseed.river-clay.icon",
    worldAssetId: "asset.item.fireseed.river-clay.world",
    silhouette: "clay",
    tags: ["raw", "mineral", "fireseed"]
  },
  {
    id: "item.fireseed.flint",
    nameKey: "content.item.fireseed.flint.name",
    descriptionKey: "content.item.fireseed.flint.description",
    iconAssetId: "asset.item.fireseed.flint.icon",
    worldAssetId: "asset.item.fireseed.flint.world",
    silhouette: "shard",
    tags: ["raw", "mineral", "fireseed"]
  },
  {
    id: "item.fireseed.moss-gel",
    nameKey: "content.item.fireseed.moss-gel.name",
    descriptionKey: "content.item.fireseed.moss-gel.description",
    iconAssetId: "asset.item.fireseed.moss-gel.icon",
    worldAssetId: "asset.item.fireseed.moss-gel.world",
    silhouette: "gel",
    tags: ["raw", "organic", "fireseed"]
  },
  {
    id: "item.fireseed.salt-crystal",
    nameKey: "content.item.fireseed.salt-crystal.name",
    descriptionKey: "content.item.fireseed.salt-crystal.description",
    iconAssetId: "asset.item.fireseed.salt-crystal.icon",
    worldAssetId: "asset.item.fireseed.salt-crystal.world",
    silhouette: "crystal",
    tags: ["raw", "mineral", "fireseed"]
  },
  {
    id: "item.wood-plank",
    nameKey: "content.item.wood-plank.name",
    descriptionKey: "content.item.wood-plank.description",
    iconAssetId: "asset.item.wood-plank.icon",
    worldAssetId: "asset.item.wood-plank.world",
    silhouette: "plank",
    tags: ["processed", "construction"]
  }
];

/** Root-era projection preserving the historical eleven-item order. */
export const FIRESEED_ERA_ITEMS: readonly ItemDefinition[] = [
  ...FIRESEED_ITEMS.slice(0, 6),
  ...CROSS_ERA_BASE_ITEMS,
  FIRESEED_ITEMS[6]!
];
