import type { ItemDefinition } from "../../content-model";

export const STEAM_ITEMS: readonly ItemDefinition[] = Object.freeze([
  item("item.steam.tar-sand", "content.item.steam.tar-sand.name", "asset.item.steam.tar-sand.icon", "asset.item.steam.tar-sand.world", "raw"),
  item("item.steam.graphite", "content.item.steam.graphite.name", "asset.item.steam.graphite.icon", "asset.item.steam.graphite.world", "raw"),
  item("item.steam.sulfur-crystal", "content.item.steam.sulfur-crystal.name", "asset.item.steam.sulfur-crystal.icon", "asset.item.steam.sulfur-crystal.world", "raw"),
  item("item.steam.hot-spring-brine", "content.item.steam.hot-spring-brine.name", "asset.item.steam.hot-spring-brine.icon", "asset.item.steam.hot-spring-brine.world", "raw"),
  item("item.steam.iron-rich-clay", "content.item.steam.iron-rich-clay.name", "asset.item.steam.iron-rich-clay.icon", "asset.item.steam.iron-rich-clay.world", "raw"),
  item("item.steam.coke", "content.item.steam.coke.name", "asset.item.steam.coke.icon", "asset.item.steam.coke.world", "processed"),
  item("item.steam.carbon-fuel", "content.item.steam.carbon-fuel.name", "asset.item.steam.carbon-fuel.icon", "asset.item.steam.carbon-fuel.world", "processed"),
  item("item.steam.enzyme-catalyst", "content.item.steam.enzyme-catalyst.name", "asset.item.steam.enzyme-catalyst.icon", "asset.item.steam.enzyme-catalyst.world", "processed"),
  item("item.steam.bio-carbon", "content.item.steam.bio-carbon.name", "asset.item.steam.bio-carbon.icon", "asset.item.steam.bio-carbon.world", "processed"),
  item("item.steam.steam-oil", "content.item.steam.steam-oil.name", "asset.item.steam.steam-oil.icon", "asset.item.steam.steam-oil.world", "processed"),
  item("item.steam.refractory-brick", "content.item.steam.refractory-brick.name", "asset.item.steam.refractory-brick.icon", "asset.item.steam.refractory-brick.world", "processed"),
  item("item.steam.pressure-vessel", "content.item.steam.pressure-vessel.name", "asset.item.steam.pressure-vessel.icon", "asset.item.steam.pressure-vessel.world", "processed"),
  item("item.steam.boiler-tube", "content.item.steam.boiler-tube.name", "asset.item.steam.boiler-tube.icon", "asset.item.steam.boiler-tube.world", "processed"),
  item("item.steam.piston-ring", "content.item.steam.piston-ring.name", "asset.item.steam.piston-ring.icon", "asset.item.steam.piston-ring.world", "processed"),
  item("item.steam.steam-valve", "content.item.steam.steam-valve.name", "asset.item.steam.steam-valve.icon", "asset.item.steam.steam-valve.world", "processed"),
  item("item.steam.thermal-bearing", "content.item.steam.thermal-bearing.name", "asset.item.steam.thermal-bearing.icon", "asset.item.steam.thermal-bearing.world", "processed"),
  item("item.steam.insulation-felt", "content.item.steam.insulation-felt.name", "asset.item.steam.insulation-felt.icon", "asset.item.steam.insulation-felt.world", "processed"),
  item("item.steam.steam-engine-core", "content.item.steam.steam-engine-core.name", "asset.item.steam.steam-engine-core.icon", "asset.item.steam.steam-engine-core.world", "processed"),
  item("item.steam.heat-exchanger", "content.item.steam.heat-exchanger.name", "asset.item.steam.heat-exchanger.icon", "asset.item.steam.heat-exchanger.world", "processed"),
  item("item.steam.turbine-blade", "content.item.steam.turbine-blade.name", "asset.item.steam.turbine-blade.icon", "asset.item.steam.turbine-blade.world", "processed"),
  item("item.steam.pump-governor", "content.item.steam.pump-governor.name", "asset.item.steam.pump-governor.icon", "asset.item.steam.pump-governor.world", "processed"),
  item("item.steam.pressure-gauge", "content.item.steam.pressure-gauge.name", "asset.item.steam.pressure-gauge.icon", "asset.item.steam.pressure-gauge.world", "processed"),
  item("item.steam.catalytic-bed", "content.item.steam.catalytic-bed.name", "asset.item.steam.catalytic-bed.icon", "asset.item.steam.catalytic-bed.world", "processed"),
  item("item.steam.boiler-module", "content.item.steam.boiler-module.name", "asset.item.steam.boiler-module.icon", "asset.item.steam.boiler-module.world", "processed"),
  item("item.steam.rail-coupler", "content.item.steam.rail-coupler.name", "asset.item.steam.rail-coupler.icon", "asset.item.steam.rail-coupler.world", "processed"),
  item("item.steam.batch-drum", "content.item.steam.batch-drum.name", "asset.item.steam.batch-drum.icon", "asset.item.steam.batch-drum.world", "processed"),
  item("item.steam.steam-process-manual", "content.item.steam.steam-process-manual.name", "asset.item.steam.steam-process-manual.icon", "asset.item.steam.steam-process-manual.world", "processed"),
]);

function item(
  id: ItemDefinition["id"],
  nameKey: ItemDefinition["nameKey"],
  iconAssetId: NonNullable<ItemDefinition["iconAssetId"]>,
  worldAssetId: NonNullable<ItemDefinition["worldAssetId"]>,
  tier: "raw" | "processed"
): ItemDefinition {
  return {
    id, nameKey,
    descriptionKey: nameKey.replace(/\.name$/, ".description") as ItemDefinition["descriptionKey"],
    iconAssetId, worldAssetId,
    silhouette: tier === "raw" ? "porous-cluster" : "single-core",
    tags: [tier, "steam"]
  };
}

export const STEAM_ERA_ITEMS = STEAM_ITEMS;
