import type { ItemDefinition } from "../../content-model";

export const ELECTRIC_ITEMS: readonly ItemDefinition[] = Object.freeze([
  item("item.electric.zinc-ore", "content.item.electric.zinc-ore.name", "asset.item.electric.zinc-ore.icon", "asset.item.electric.zinc-ore.world", "raw"),
  item("item.electric.nickel-ore", "content.item.electric.nickel-ore.name", "asset.item.electric.nickel-ore.icon", "asset.item.electric.nickel-ore.world", "raw"),
  item("item.electric.mica", "content.item.electric.mica.name", "asset.item.electric.mica.icon", "asset.item.electric.mica.world", "raw"),
  item("item.electric.silver-sand", "content.item.electric.silver-sand.name", "asset.item.electric.silver-sand.icon", "asset.item.electric.silver-sand.world", "raw"),
  item("item.electric.quartz-crystal", "content.item.electric.quartz-crystal.name", "asset.item.electric.quartz-crystal.icon", "asset.item.electric.quartz-crystal.world", "raw"),
  item("item.electric.copper-wire", "content.item.electric.copper-wire.name", "asset.item.electric.copper-wire.icon", "asset.item.electric.copper-wire.world", "processed"),
  item("item.electric.zinc-plate", "content.item.electric.zinc-plate.name", "asset.item.electric.zinc-plate.icon", "asset.item.electric.zinc-plate.world", "processed"),
  item("item.electric.nickel-ingot", "content.item.electric.nickel-ingot.name", "asset.item.electric.nickel-ingot.icon", "asset.item.electric.nickel-ingot.world", "processed"),
  item("item.electric.mica-sheet", "content.item.electric.mica-sheet.name", "asset.item.electric.mica-sheet.icon", "asset.item.electric.mica-sheet.world", "processed"),
  item("item.electric.silver-contact", "content.item.electric.silver-contact.name", "asset.item.electric.silver-contact.icon", "asset.item.electric.silver-contact.world", "processed"),
  item("item.electric.silicon-wafer", "content.item.electric.silicon-wafer.name", "asset.item.electric.silicon-wafer.icon", "asset.item.electric.silicon-wafer.world", "processed"),
  item("item.electric.copper-coil", "content.item.electric.copper-coil.name", "asset.item.electric.copper-coil.icon", "asset.item.electric.copper-coil.world", "processed"),
  item("item.electric.capacitor-cell", "content.item.electric.capacitor-cell.name", "asset.item.electric.capacitor-cell.icon", "asset.item.electric.capacitor-cell.world", "processed"),
  item("item.electric.resistor-pack", "content.item.electric.resistor-pack.name", "asset.item.electric.resistor-pack.icon", "asset.item.electric.resistor-pack.world", "processed"),
  item("item.electric.insulated-cable", "content.item.electric.insulated-cable.name", "asset.item.electric.insulated-cable.icon", "asset.item.electric.insulated-cable.world", "processed"),
  item("item.electric.relay-core", "content.item.electric.relay-core.name", "asset.item.electric.relay-core.icon", "asset.item.electric.relay-core.world", "processed"),
  item("item.electric.rectifier-plate", "content.item.electric.rectifier-plate.name", "asset.item.electric.rectifier-plate.icon", "asset.item.electric.rectifier-plate.world", "processed"),
  item("item.electric.power-unit", "content.item.electric.power-unit.name", "asset.item.electric.power-unit.icon", "asset.item.electric.power-unit.world", "processed"),
  item("item.electric.motor-stator", "content.item.electric.motor-stator.name", "asset.item.electric.motor-stator.icon", "asset.item.electric.motor-stator.world", "processed"),
  item("item.electric.transformer-core", "content.item.electric.transformer-core.name", "asset.item.electric.transformer-core.icon", "asset.item.electric.transformer-core.world", "processed"),
  item("item.electric.switchgear-module", "content.item.electric.switchgear-module.name", "asset.item.electric.switchgear-module.icon", "asset.item.electric.switchgear-module.world", "processed"),
  item("item.electric.sensor-probe", "content.item.electric.sensor-probe.name", "asset.item.electric.sensor-probe.icon", "asset.item.electric.sensor-probe.world", "processed"),
  item("item.electric.grid-meter", "content.item.electric.grid-meter.name", "asset.item.electric.grid-meter.icon", "asset.item.electric.grid-meter.world", "processed"),
  item("item.electric.power-conduit", "content.item.electric.power-conduit.name", "asset.item.electric.power-conduit.icon", "asset.item.electric.power-conduit.world", "processed"),
  item("item.electric.battery-rack", "content.item.electric.battery-rack.name", "asset.item.electric.battery-rack.icon", "asset.item.electric.battery-rack.world", "processed"),
  item("item.electric.substation-busbar", "content.item.electric.substation-busbar.name", "asset.item.electric.substation-busbar.icon", "asset.item.electric.substation-busbar.world", "processed"),
  item("item.electric.circuit-textbook", "content.item.electric.circuit-textbook.name", "asset.item.electric.circuit-textbook.icon", "asset.item.electric.circuit-textbook.world", "processed"),
  item("item.electric.city-signal-beacon", "content.item.electric.city-signal-beacon.name", "asset.item.electric.city-signal-beacon.icon", "asset.item.electric.city-signal-beacon.world", "processed"),
  item("item.electric.electrification-charter", "content.item.electric.electrification-charter.name", "asset.item.electric.electrification-charter.icon", "asset.item.electric.electrification-charter.world", "processed"),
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
    tags: [tier, "electric"]
  };
}

export const ELECTRIC_ERA_ITEMS = ELECTRIC_ITEMS;
