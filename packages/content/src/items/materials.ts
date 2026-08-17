import type { ItemDefinition } from "../content-model";

export const FIVE_RESOURCE_ITEMS: readonly ItemDefinition[] = [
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
    id: "item.iron-ore",
    nameKey: "content.item.iron-ore.name",
    descriptionKey: "content.item.iron-ore.description",
    iconAssetId: "asset.item.iron-ore.icon",
    worldAssetId: "asset.item.iron-ore.world",
    silhouette: "faceted-block",
    tags: ["raw", "ore", "mechanical"]
  },
  {
    id: "item.copper-ore",
    nameKey: "content.item.copper-ore.name",
    descriptionKey: "content.item.copper-ore.description",
    iconAssetId: "asset.item.copper-ore.icon",
    worldAssetId: "asset.item.copper-ore.world",
    silhouette: "branch",
    tags: ["raw", "ore", "control"]
  },
  {
    id: "item.coal",
    nameKey: "content.item.coal.name",
    descriptionKey: "content.item.coal.description",
    iconAssetId: "asset.item.coal.icon",
    worldAssetId: "asset.item.coal.world",
    silhouette: "porous-cluster",
    tags: ["raw", "mineral", "processing"]
  },
  {
    id: "item.gold-ore",
    nameKey: "content.item.gold-ore.name",
    descriptionKey: "content.item.gold-ore.description",
    iconAssetId: "asset.item.gold-ore.icon",
    worldAssetId: "asset.item.gold-ore.world",
    silhouette: "contact",
    tags: ["raw", "ore", "precision"]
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
