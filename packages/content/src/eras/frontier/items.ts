import type { ItemDefinition } from "../../content-model";
import type { ItemId } from "@fluxloom/sim";

const RAW_FRONTIER_ITEMS = [
  ["limestone", "faceted-block"],
  ["quartz-sand", "porous-cluster"],
  ["sulfur-clay", "clay"],
  ["hardwood", "log"],
  ["mineral-fiber", "fiber"]
] as const;

const PROCESSED_FRONTIER_ITEMS = [
  "iron-plate",
  "quicklime",
  "glass-blank",
  "sulfur-compound",
  "hardwood-plank",
  "woven-mineral-cloth",
  "structural-frame",
  "mechanical-part",
  "glass-tube",
  "bearing-set",
  "fastener-set",
  "reinforced-panel",
  "pump-core",
  "gear-train",
  "pressure-seal",
  "survey-lens",
  "buffer-cassette",
  "outpost-service-kit",
  "settlement-beam",
  "service-conduit",
  "water-tank",
  "roadbed-slab",
  "repair-crate",
  "frontier-charter",
  "land-survey-map",
  "workshop-permit",
  "field-medicine-kit",
  "settlement-archive"
] as const;

export const FRONTIER_ITEM_IDS: readonly ItemId[] = Object.freeze([
  "item.iron-ore",
  ...RAW_FRONTIER_ITEMS.map(([slug]) => `item.frontier.${slug}` as const),
  ...PROCESSED_FRONTIER_ITEMS.map(
    (slug) => `item.frontier.${slug}` as const
  )
]);

/** Exact current-executable Frontier additions; item.iron-ore remains owned by materials.ts. */
export const FRONTIER_ITEMS: readonly ItemDefinition[] = Object.freeze([
  ...RAW_FRONTIER_ITEMS.map(([slug, silhouette]) =>
    item(slug, silhouette, ["raw", "frontier"])
  ),
  ...PROCESSED_FRONTIER_ITEMS.map((slug) =>
    item(
      slug,
      slug.includes("plank") || slug.includes("beam")
        ? "plank"
        : "single-core",
      ["processed", "frontier"]
    )
  )
]);

function item(
  slug: string,
  silhouette: ItemDefinition["silhouette"],
  tags: readonly string[]
): ItemDefinition {
  return {
    id: `item.frontier.${slug}`,
    nameKey: `content.item.frontier.${slug}.name`,
    descriptionKey: `content.item.frontier.${slug}.description`,
    iconAssetId: `asset.item.frontier.${slug}.icon`,
    worldAssetId: `asset.item.frontier.${slug}.world`,
    silhouette,
    tags
  };
}

export const FRONTIER_ERA_ITEMS = FRONTIER_ITEMS;
