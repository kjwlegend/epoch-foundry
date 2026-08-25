import type { ItemDefinition } from "../../content-model";

export const AUTOMATION_ITEMS: readonly ItemDefinition[] = Object.freeze([
  item("item.automation.rare-earth-ore", "content.item.automation.rare-earth-ore.name", "asset.item.automation.rare-earth-ore.icon", "asset.item.automation.rare-earth-ore.world", "raw"),
  item("item.automation.cobalt-ore", "content.item.automation.cobalt-ore.name", "asset.item.automation.cobalt-ore.icon", "asset.item.automation.cobalt-ore.world", "raw"),
  item("item.automation.lithium-brine", "content.item.automation.lithium-brine.name", "asset.item.automation.lithium-brine.icon", "asset.item.automation.lithium-brine.world", "raw"),
  item("item.automation.optical-crystal", "content.item.automation.optical-crystal.name", "asset.item.automation.optical-crystal.icon", "asset.item.automation.optical-crystal.world", "raw"),
  item("item.automation.polymer-feedstock", "content.item.automation.polymer-feedstock.name", "asset.item.automation.polymer-feedstock.icon", "asset.item.automation.polymer-feedstock.world", "raw"),
  item("item.automation.gold-contact", "content.item.automation.gold-contact.name", "asset.item.automation.gold-contact.icon", "asset.item.automation.gold-contact.world", "processed"),
  item("item.automation.rare-earth-magnet", "content.item.automation.rare-earth-magnet.name", "asset.item.automation.rare-earth-magnet.icon", "asset.item.automation.rare-earth-magnet.world", "processed"),
  item("item.automation.cobalt-alloy", "content.item.automation.cobalt-alloy.name", "asset.item.automation.cobalt-alloy.icon", "asset.item.automation.cobalt-alloy.world", "processed"),
  item("item.automation.lithium-cell", "content.item.automation.lithium-cell.name", "asset.item.automation.lithium-cell.icon", "asset.item.automation.lithium-cell.world", "processed"),
  item("item.automation.optical-glass", "content.item.automation.optical-glass.name", "asset.item.automation.optical-glass.icon", "asset.item.automation.optical-glass.world", "processed"),
  item("item.automation.polymer-resin", "content.item.automation.polymer-resin.name", "asset.item.automation.polymer-resin.icon", "asset.item.automation.polymer-resin.world", "processed"),
  item("item.automation.control-circuit", "content.item.automation.control-circuit.name", "asset.item.automation.control-circuit.icon", "asset.item.automation.control-circuit.world", "processed"),
  item("item.automation.sensor-module", "content.item.automation.sensor-module.name", "asset.item.automation.sensor-module.icon", "asset.item.automation.sensor-module.world", "processed"),
  item("item.automation.servo-motor", "content.item.automation.servo-motor.name", "asset.item.automation.servo-motor.icon", "asset.item.automation.servo-motor.world", "processed"),
  item("item.automation.logic-array", "content.item.automation.logic-array.name", "asset.item.automation.logic-array.icon", "asset.item.automation.logic-array.world", "processed"),
  item("item.automation.memory-wafer", "content.item.automation.memory-wafer.name", "asset.item.automation.memory-wafer.icon", "asset.item.automation.memory-wafer.world", "processed"),
  item("item.automation.actuator-joint", "content.item.automation.actuator-joint.name", "asset.item.automation.actuator-joint.icon", "asset.item.automation.actuator-joint.world", "processed"),
  item("item.automation.robot-chassis", "content.item.automation.robot-chassis.name", "asset.item.automation.robot-chassis.icon", "asset.item.automation.robot-chassis.world", "processed"),
  item("item.automation.machine-vision-core", "content.item.automation.machine-vision-core.name", "asset.item.automation.machine-vision-core.icon", "asset.item.automation.machine-vision-core.world", "processed"),
  item("item.automation.knowledge-carrier", "content.item.automation.knowledge-carrier.name", "asset.item.automation.knowledge-carrier.icon", "asset.item.automation.knowledge-carrier.world", "processed"),
  item("item.automation.control-cabinet", "content.item.automation.control-cabinet.name", "asset.item.automation.control-cabinet.icon", "asset.item.automation.control-cabinet.world", "processed"),
  item("item.automation.data-trunk", "content.item.automation.data-trunk.name", "asset.item.automation.data-trunk.icon", "asset.item.automation.data-trunk.world", "processed"),
  item("item.automation.autonomy-protocol", "content.item.automation.autonomy-protocol.name", "asset.item.automation.autonomy-protocol.icon", "asset.item.automation.autonomy-protocol.world", "processed"),
  item("item.automation.production-genome", "content.item.automation.production-genome.name", "asset.item.automation.production-genome.icon", "asset.item.automation.production-genome.world", "processed"),
  item("item.automation.unattended-zone-license", "content.item.automation.unattended-zone-license.name", "asset.item.automation.unattended-zone-license.icon", "asset.item.automation.unattended-zone-license.world", "processed"),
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
    tags: [tier, "automation"]
  };
}

export const AUTOMATION_ERA_ITEMS = AUTOMATION_ITEMS;
