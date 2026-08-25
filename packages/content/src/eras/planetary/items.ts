import type { ItemDefinition } from "../../content-model";

export const PLANETARY_ITEMS: readonly ItemDefinition[] = Object.freeze([
  item("item.planetary.algae-biomass", "raw", "asset.item.planetary.algae-biomass.world", "asset.item.planetary.algae-biomass.icon"),
  item("item.planetary.basalt-fiber", "raw", "asset.item.planetary.basalt-fiber.world", "asset.item.planetary.basalt-fiber.icon"),
  item("item.planetary.titanium-sand", "raw", "asset.item.planetary.titanium-sand.world", "asset.item.planetary.titanium-sand.icon"),
  item("item.planetary.atmospheric-nitrogen", "raw", "asset.item.planetary.atmospheric-nitrogen.world", "asset.item.planetary.atmospheric-nitrogen.icon"),
  item("item.planetary.saline-water", "raw", "asset.item.planetary.saline-water.world", "asset.item.planetary.saline-water.icon"),
  item("item.planetary.microbial-culture", "raw", "asset.item.planetary.microbial-culture.world", "asset.item.planetary.microbial-culture.icon"),
  item("item.planetary.bio-resin", "processed", "asset.item.planetary.bio-resin.world", "asset.item.planetary.bio-resin.icon"),
  item("item.planetary.composite-fiber", "processed", "asset.item.planetary.composite-fiber.world", "asset.item.planetary.composite-fiber.icon"),
  item("item.planetary.titanium-plate", "processed", "asset.item.planetary.titanium-plate.world", "asset.item.planetary.titanium-plate.icon"),
  item("item.planetary.ammonia", "processed", "asset.item.planetary.ammonia.world", "asset.item.planetary.ammonia.icon"),
  item("item.planetary.purified-water", "processed", "asset.item.planetary.purified-water.world", "asset.item.planetary.purified-water.icon"),
  item("item.planetary.nutrient-gel", "processed", "asset.item.planetary.nutrient-gel.world", "asset.item.planetary.nutrient-gel.icon"),
  item("item.planetary.composite-panel", "processed", "asset.item.planetary.composite-panel.world", "asset.item.planetary.composite-panel.icon"),
  item("item.planetary.habitat-seal", "processed", "asset.item.planetary.habitat-seal.world", "asset.item.planetary.habitat-seal.icon"),
  item("item.planetary.life-support-membrane", "processed", "asset.item.planetary.life-support-membrane.world", "asset.item.planetary.life-support-membrane.icon"),
  item("item.planetary.orbital-ceramic", "processed", "asset.item.planetary.orbital-ceramic.world", "asset.item.planetary.orbital-ceramic.icon"),
  item("item.planetary.radiation-laminate", "processed", "asset.item.planetary.radiation-laminate.world", "asset.item.planetary.radiation-laminate.icon"),
  item("item.planetary.cryogenic-pipe", "processed", "asset.item.planetary.cryogenic-pipe.world", "asset.item.planetary.cryogenic-pipe.icon"),
  item("item.planetary.ecological-substrate", "processed", "asset.item.planetary.ecological-substrate.world", "asset.item.planetary.ecological-substrate.icon"),
  item("item.planetary.life-support-medium", "processed", "asset.item.planetary.life-support-medium.world", "asset.item.planetary.life-support-medium.icon"),
  item("item.planetary.carbon-scrubber", "processed", "asset.item.planetary.carbon-scrubber.world", "asset.item.planetary.carbon-scrubber.icon"),
  item("item.planetary.water-recycler-core", "processed", "asset.item.planetary.water-recycler-core.world", "asset.item.planetary.water-recycler-core.icon"),
  item("item.planetary.climate-regulator", "processed", "asset.item.planetary.climate-regulator.world", "asset.item.planetary.climate-regulator.icon"),
  item("item.planetary.orbital-component", "processed", "asset.item.planetary.orbital-component.world", "asset.item.planetary.orbital-component.icon"),
  item("item.planetary.biosphere-seed-bank", "processed", "asset.item.planetary.biosphere-seed-bank.world", "asset.item.planetary.biosphere-seed-bank.icon"),
  item("item.planetary.planetary-census-core", "processed", "asset.item.planetary.planetary-census-core.world", "asset.item.planetary.planetary-census-core.icon"),
  item("item.planetary.continuity-charter", "processed", "asset.item.planetary.continuity-charter.world", "asset.item.planetary.continuity-charter.icon")
]);

function item(
  id: ItemDefinition["id"],
  tier: "raw" | "processed",
  worldAssetId: NonNullable<ItemDefinition["worldAssetId"]>,
  iconAssetId: NonNullable<ItemDefinition["iconAssetId"]>
): ItemDefinition {
  return {
    id,
    nameKey: `content.${id}.name`,
    descriptionKey: `content.${id}.description`,
    iconAssetId,
    worldAssetId,
    silhouette: tier === "raw" ? "porous-cluster" : "single-core",
    tags: [tier, "planetary"]
  };
}

export const PLANETARY_ERA_ITEMS = PLANETARY_ITEMS;
