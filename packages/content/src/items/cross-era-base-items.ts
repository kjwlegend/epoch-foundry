import type { ItemDefinition } from "../content-model";

/** Base item definitions introduced by later eras but shared by the root catalog. */
export const CROSS_ERA_BASE_ITEMS: readonly ItemDefinition[] = [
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
  }
];
