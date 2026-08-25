import { Assets, Cache, Rectangle, Texture } from "pixi.js";
import {
  CURRENT_ERA_PRESENTATION_REGISTRY_V1
} from "@fluxloom/content";
import type { ItemId, ResourceNodeId } from "@fluxloom/sim";
import type {
  RuntimeEraId
} from "../../application/civilization/era-id";
import {
  resolveV5RuntimeAssetUrl,
  sha256
} from "./v5-runtime-visual-manifest";
import {
  CURRENT_AUTOMATION_BUILDING_IDS,
  CURRENT_AUTOMATION_ITEM_IDS,
  CURRENT_AUTOMATION_RESOURCE_NODE_IDS,
  CURRENT_ELECTRIC_BUILDING_IDS,
  CURRENT_ELECTRIC_ITEM_IDS,
  CURRENT_ELECTRIC_RESOURCE_NODE_IDS,
  CURRENT_FRONTIER_BUILDING_IDS,
  CURRENT_FRONTIER_RESOURCE_NODE_IDS,
  CURRENT_PLANETARY_BUILDING_IDS,
  CURRENT_PLANETARY_ITEM_IDS,
  CURRENT_PLANETARY_RESOURCE_NODE_IDS,
  CURRENT_PLAYER_VISUAL_FAMILY_HASHES,
  CURRENT_STARSEED_BUILDING_IDS,
  CURRENT_STARSEED_ITEM_IDS,
  CURRENT_STARSEED_RESOURCE_NODE_IDS,
  CURRENT_STEAM_BUILDING_IDS,
  CURRENT_STEAM_PROCESSED_ITEM_IDS,
  CURRENT_STEAM_RAW_ITEM_IDS as REGISTRY_STEAM_RAW_ITEM_IDS,
  CURRENT_STEAM_RESOURCE_NODE_IDS as REGISTRY_STEAM_RESOURCE_NODE_IDS,
  HOLD_ELECTRIC_BUILDING_IDS,
  HOLD_ELECTRIC_ITEM_IDS,
  HOLD_AUTOMATION_BUILDING_IDS,
  HOLD_AUTOMATION_ITEM_IDS,
  HOLD_PLANETARY_BUILDING_IDS,
  HOLD_PLANETARY_ITEM_IDS,
  HOLD_STARSEED_BUILDING_IDS,
  HOLD_STARSEED_ITEM_IDS,
  HOLD_STEAM_BUILDING_IDS,
  HOLD_STEAM_ITEM_IDS,
  loadCurrentPlayerVisualRegistry,
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256 as REGISTRY_SHA256
} from "../../application/assets/current-player-visual-registry";
import {
  parseCurrentSpecializedExtractorPublication,
  parseCurrentSplitterPublication
} from "../../application/assets/current-build-catalog-assets";
export {
  loadCurrentBuildCatalogAssets,
  parseCurrentSpecializedExtractorPublication,
  parseCurrentSplitterPublication,
  type CurrentBuildCatalogAssets,
  type CurrentBuildCatalogFrame,
  type CurrentPublishedBuildingFrame
} from "../../application/assets/current-build-catalog-assets";

export const V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL =
  "/assets/manifests/v5-current-player-visuals-v1.json";
export const V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256 =
  REGISTRY_SHA256;

const WORLD_RESOURCE_MANIFEST_ID = "v5-fireseed-native-resource-design-v1";
const WORLD_RESOURCE_MANIFEST_SHA256 =
  "a0a1628705b6defafe4caa882b5c9aad58ca932d573fd956b232e454bef81942";
const BUILDING_MANIFEST_ID = "v5-fireseed-building-identities-v1";
const BUILDING_MANIFEST_SHA256 =
  "78afcbc5e6b44b3170542707c19b599d90b470c3a41f802560d0fe48f8c1f136";
const LIGHTING_BUILDING_MANIFEST_ID = "v5-fireseed-standalone-lighting-buildings-v1";
const LIGHTING_BUILDING_MANIFEST_SHA256 =
  "de00017467212dd033ca3ed0a8c14d50e39a8277e9c69531b12a315b4e3ee79e";
const SPECIALIZED_EXTRACTOR_MANIFEST_ID =
  "v5-fireseed-specialized-extractors-v1";
const SPECIALIZED_EXTRACTOR_MANIFEST_SHA256 =
  "68730c5f834854b05c0d5683e20f24e350f69032a838e0d10636c8110ea433ba";
const SPLITTER_MANIFEST_ID = "v5-fireseed-three-four-phase-splitters-v1";
const SPLITTER_MANIFEST_SHA256 =
  "7d821949a559c0c94b2721c381b68a80625b4eafd478a78b51815006abf80910";
const FRONTIER_RESOURCE_MANIFEST_ID =
  "v5-frontier-native-resource-design-v1";
const FRONTIER_ITEM_MANIFEST_ID = "v5-frontier-material-items-v1";
const FRONTIER_BUILDING_MANIFEST_ID =
  "v5-frontier-building-identities-v1";
const STEAM_RESOURCE_MANIFEST_ID =
  "v5-steam-native-resource-design-v1";
const STEAM_ITEM_MANIFEST_ID = "v5-steam-raw-item-identities-v1";
const STEAM_PROCESSED_ITEM_MANIFEST_ID = "v5-steam-material-items-v1";
const STEAM_BUILDING_MANIFEST_ID = "v5-steam-building-identities-v1";
const STEAM_COAL_RESOURCE_MANIFEST_ID =
  "v5-fireseed-world-resource-nodes-v1";
const ELECTRIC_RESOURCE_MANIFEST_ID =
  "v5-electric-native-resource-design-v1";
const ELECTRIC_ITEM_MANIFEST_ID = "v5-electric-material-items-v1";
const ELECTRIC_BUILDING_MANIFEST_ID =
  "v5-electric-building-identities-v1";
const AUTOMATION_RESOURCE_MANIFEST_ID =
  "v5-automation-native-resource-design-v1";
const AUTOMATION_ITEM_MANIFEST_ID = "v5-automation-material-items-v1";
const AUTOMATION_BUILDING_MANIFEST_ID =
  "v5-automation-building-identities-v1";
const PLANETARY_RESOURCE_MANIFEST_ID =
  "v5-planetary-native-resource-nodes-v1";
const PLANETARY_ITEM_MANIFEST_ID = "v5-planetary-material-items-v1";
const PLANETARY_BUILDING_MANIFEST_ID =
  "v5-planetary-building-identities-v1";
const STARSEED_RESOURCE_MANIFEST_ID =
  "v5-starseed-native-resource-nodes-v1";
const STARSEED_ITEM_MANIFEST_ID = "v5-starseed-material-items-v1";
const STARSEED_BUILDING_MANIFEST_ID =
  "v5-starseed-building-identities-v1";

const LATER_ERA_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.coal-layer",
  "asset.world.resource-node.iron-surface",
  "asset.world.resource-node.copper-vein",
  "asset.world.resource-node.gold-surface"
] as const;

const LATER_ERA_RESOURCE_NODE_IDS = [
  "resource-node.coal-layer",
  "resource-node.iron-surface",
  "resource-node.copper-vein",
  "resource-node.gold-surface"
] as const;

const STEAM_COAL_RESOURCE_NODE_ASSET_ID =
  "asset.world.resource-node.coal-layer";
const ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID =
  "asset.world.resource-node.copper-vein";
const AUTOMATION_GOLD_RESOURCE_NODE_ASSET_ID =
  "asset.world.resource-node.gold-surface";

export const CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS = [
  "building.fireseed.extractor-river-clay",
  "building.fireseed.extractor-flint",
  "building.fireseed.extractor-moss-gel",
  "building.fireseed.extractor-salt-crystal"
] as const;

const CURRENT_SPECIALIZED_EXTRACTOR_ASSET_SET_IDS = [
  "asset.building.fireseed.extractor-river-clay",
  "asset.building.fireseed.extractor-flint",
  "asset.building.fireseed.extractor-moss-gel",
  "asset.building.fireseed.extractor-salt-crystal"
] as const;

const CURRENT_SPECIALIZED_EXTRACTOR_FOOTPRINTS = [
  [1, 1], [1, 2], [1, 2], [2, 2]
] as const;

export const CURRENT_SPLITTER_BUILDING_IDS = [
  "building.logistics.three-phase-splitter",
  "building.logistics.four-phase-splitter"
] as const;

const CURRENT_SPLITTER_ASSET_SET_IDS = [
  "asset.building.logistics.three-phase-splitter",
  "asset.building.logistics.four-phase-splitter"
] as const;

const CURRENT_SPLITTER_FOOTPRINTS = [[1, 1], [2, 1]] as const;

const REMOVED_PRECISION_SPLITTER_IDS = [
  "building.logistics.precision-splitter",
  "building.precision-splitter"
] as const;

const FIRESEED_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.forest",
  "asset.world.resource-node.fireseed.fiber-grass",
  "asset.world.resource-node.fireseed.river-clay",
  "asset.world.resource-node.fireseed.flint",
  "asset.world.resource-node.fireseed.moss-gel",
  "asset.world.resource-node.fireseed.salt-crystal"
] as const;

const FRONTIER_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.iron-surface",
  "asset.world.resource-node.frontier.limestone",
  "asset.world.resource-node.frontier.quartz-sand",
  "asset.world.resource-node.frontier.sulfur-clay",
  "asset.world.resource-node.frontier.hardwood",
  "asset.world.resource-node.frontier.mineral-fiber"
] as const;

export const CURRENT_STEAM_RESOURCE_NODE_IDS =
  REGISTRY_STEAM_RESOURCE_NODE_IDS;

const STEAM_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.steam.tar-sand",
  "asset.world.resource-node.steam.graphite",
  "asset.world.resource-node.steam.sulfur-crystal",
  "asset.world.resource-node.steam.hot-spring-brine",
  "asset.world.resource-node.steam.iron-rich-clay"
] as const;

const ELECTRIC_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.electric.zinc-ore",
  "asset.world.resource-node.electric.nickel-ore",
  "asset.world.resource-node.electric.mica",
  "asset.world.resource-node.electric.silver-sand",
  "asset.world.resource-node.electric.quartz-crystal"
] as const;

const AUTOMATION_RESOURCE_NODE_ASSET_IDS = [
  "asset.world.resource-node.automation.rare-earth-ore.body",
  "asset.world.resource-node.automation.cobalt-ore.body",
  "asset.world.resource-node.automation.lithium-brine.body",
  "asset.world.resource-node.automation.optical-crystal.body",
  "asset.world.resource-node.automation.polymer-feedstock.body"
] as const;

const PLANETARY_RESOURCE_NODE_ASSET_IDS = CURRENT_PLANETARY_RESOURCE_NODE_IDS.map(
  (resourceNodeId) => `asset.world.${resourceNodeId}.body`
);
const STARSEED_RESOURCE_NODE_ASSET_IDS = CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
  (resourceNodeId) => `asset.world.${resourceNodeId}.body`
);

export const CURRENT_RESOURCE_NODE_ASSET_IDS = [
  ...FIRESEED_RESOURCE_NODE_ASSET_IDS,
  ...FRONTIER_RESOURCE_NODE_ASSET_IDS,
  STEAM_COAL_RESOURCE_NODE_ASSET_ID,
  ...STEAM_RESOURCE_NODE_ASSET_IDS,
  ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID,
  ...ELECTRIC_RESOURCE_NODE_ASSET_IDS,
  AUTOMATION_GOLD_RESOURCE_NODE_ASSET_ID,
  ...AUTOMATION_RESOURCE_NODE_ASSET_IDS,
  ...PLANETARY_RESOURCE_NODE_ASSET_IDS,
  ...STARSEED_RESOURCE_NODE_ASSET_IDS
] as const;

const FIRESEED_SMALL_ICON_ASSET_IDS = [
  "asset.item.wood.icon",
  "asset.item.fireseed.fiber-grass.icon",
  "asset.item.fireseed.river-clay.icon",
  "asset.item.fireseed.flint.icon",
  "asset.item.fireseed.moss-gel.icon",
  "asset.item.fireseed.salt-crystal.icon"
] as const;

const FRONTIER_RAW_SMALL_ICON_ASSET_IDS = [
  "asset.item.iron-ore.icon",
  "asset.item.frontier.limestone.icon",
  "asset.item.frontier.quartz-sand.icon",
  "asset.item.frontier.sulfur-clay.icon",
  "asset.item.frontier.hardwood.icon",
  "asset.item.frontier.mineral-fiber.icon"
] as const;

const FRONTIER_PROCESSED_ITEM_IDS = [
  "item.frontier.iron-plate",
  "item.frontier.quicklime",
  "item.frontier.glass-blank",
  "item.frontier.sulfur-compound",
  "item.frontier.hardwood-plank",
  "item.frontier.woven-mineral-cloth",
  "item.frontier.structural-frame",
  "item.frontier.mechanical-part",
  "item.frontier.glass-tube",
  "item.frontier.bearing-set",
  "item.frontier.fastener-set",
  "item.frontier.reinforced-panel",
  "item.frontier.pump-core",
  "item.frontier.gear-train",
  "item.frontier.pressure-seal",
  "item.frontier.survey-lens",
  "item.frontier.buffer-cassette",
  "item.frontier.outpost-service-kit",
  "item.frontier.settlement-beam",
  "item.frontier.service-conduit",
  "item.frontier.water-tank",
  "item.frontier.roadbed-slab",
  "item.frontier.repair-crate",
  "item.frontier.frontier-charter",
  "item.frontier.land-survey-map",
  "item.frontier.workshop-permit",
  "item.frontier.field-medicine-kit",
  "item.frontier.settlement-archive"
] as const;

const FRONTIER_PROCESSED_SMALL_ICON_ASSET_IDS = [
  "asset.item.frontier.iron-plate.icon",
  "asset.item.frontier.quicklime.icon",
  "asset.item.frontier.glass-blank.icon",
  "asset.item.frontier.sulfur-compound.icon",
  "asset.item.frontier.hardwood-plank.icon",
  "asset.item.frontier.woven-mineral-cloth.icon",
  "asset.item.frontier.structural-frame.icon",
  "asset.item.frontier.mechanical-part.icon",
  "asset.item.frontier.glass-tube.icon",
  "asset.item.frontier.bearing-set.icon",
  "asset.item.frontier.fastener-set.icon",
  "asset.item.frontier.reinforced-panel.icon",
  "asset.item.frontier.pump-core.icon",
  "asset.item.frontier.gear-train.icon",
  "asset.item.frontier.pressure-seal.icon",
  "asset.item.frontier.survey-lens.icon",
  "asset.item.frontier.buffer-cassette.icon",
  "asset.item.frontier.outpost-service-kit.icon",
  "asset.item.frontier.settlement-beam.icon",
  "asset.item.frontier.service-conduit.icon",
  "asset.item.frontier.water-tank.icon",
  "asset.item.frontier.roadbed-slab.icon",
  "asset.item.frontier.repair-crate.icon",
  "asset.item.frontier.frontier-charter.icon",
  "asset.item.frontier.land-survey-map.icon",
  "asset.item.frontier.workshop-permit.icon",
  "asset.item.frontier.field-medicine-kit.icon",
  "asset.item.frontier.settlement-archive.icon"
] as const;

export const CURRENT_STEAM_RAW_ITEM_IDS = REGISTRY_STEAM_RAW_ITEM_IDS;

const STEAM_RAW_SMALL_ICON_ASSET_IDS = [
  "asset.item.steam.tar-sand.icon",
  "asset.item.steam.graphite.icon",
  "asset.item.steam.sulfur-crystal.icon",
  "asset.item.steam.hot-spring-brine.icon",
  "asset.item.steam.iron-rich-clay.icon"
] as const;

const STEAM_PROCESSED_SMALL_ICON_ASSET_IDS = [
  "asset.item.steam.coke.icon",
  "asset.item.steam.carbon-fuel.icon",
  "asset.item.steam.enzyme-catalyst.icon",
  "asset.item.steam.bio-carbon.icon",
  "asset.item.steam.steam-oil.icon",
  "asset.item.steam.refractory-brick.icon",
  "asset.item.steam.pressure-vessel.icon",
  "asset.item.steam.boiler-tube.icon",
  "asset.item.steam.piston-ring.icon",
  "asset.item.steam.steam-valve.icon",
  "asset.item.steam.thermal-bearing.icon",
  "asset.item.steam.insulation-felt.icon",
  "asset.item.steam.steam-engine-core.icon",
  "asset.item.steam.heat-exchanger.icon",
  "asset.item.steam.turbine-blade.icon",
  "asset.item.steam.pump-governor.icon",
  "asset.item.steam.pressure-gauge.icon",
  "asset.item.steam.catalytic-bed.icon",
  "asset.item.steam.boiler-module.icon",
  "asset.item.steam.rail-coupler.icon",
  "asset.item.steam.batch-drum.icon",
  "asset.item.steam.steam-process-manual.icon"
] as const;

const ELECTRIC_SMALL_ICON_ASSET_IDS = CURRENT_ELECTRIC_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.icon`
);

const AUTOMATION_SMALL_ICON_ASSET_IDS = [
  "asset.item.automation.rare-earth-ore.icon",
  "asset.item.automation.cobalt-ore.icon",
  "asset.item.automation.lithium-brine.icon",
  "asset.item.automation.optical-crystal.icon",
  "asset.item.automation.polymer-feedstock.icon",
  "asset.item.automation.gold-contact.icon",
  "asset.item.automation.rare-earth-magnet.icon",
  "asset.item.automation.cobalt-alloy.icon",
  "asset.item.automation.lithium-cell.icon",
  "asset.item.automation.optical-glass.icon",
  "asset.item.automation.polymer-resin.icon",
  "asset.item.automation.control-circuit.icon",
  "asset.item.automation.sensor-module.icon",
  "asset.item.automation.servo-motor.icon",
  "asset.item.automation.logic-array.icon",
  "asset.item.automation.memory-wafer.icon",
  "asset.item.automation.actuator-joint.icon",
  "asset.item.automation.robot-chassis.icon",
  "asset.item.automation.machine-vision-core.icon",
  "asset.item.automation.knowledge-carrier.icon",
  "asset.item.automation.control-cabinet.icon",
  "asset.item.automation.data-trunk.icon",
  "asset.item.automation.autonomy-protocol.icon",
  "asset.item.automation.production-genome.icon",
  "asset.item.automation.unattended-zone-license.icon"
] as const;

const PLANETARY_SMALL_ICON_ASSET_IDS = CURRENT_PLANETARY_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.icon`
);
const STARSEED_SMALL_ICON_ASSET_IDS = CURRENT_STARSEED_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.icon`
);

export const CURRENT_SMALL_ICON_ASSET_IDS = [
  ...FIRESEED_SMALL_ICON_ASSET_IDS,
  ...FRONTIER_RAW_SMALL_ICON_ASSET_IDS,
  ...FRONTIER_PROCESSED_SMALL_ICON_ASSET_IDS,
  ...STEAM_RAW_SMALL_ICON_ASSET_IDS,
  ...STEAM_PROCESSED_SMALL_ICON_ASSET_IDS,
  ...ELECTRIC_SMALL_ICON_ASSET_IDS,
  ...AUTOMATION_SMALL_ICON_ASSET_IDS,
  ...PLANETARY_SMALL_ICON_ASSET_IDS,
  ...STARSEED_SMALL_ICON_ASSET_IDS
] as const;

const FIRESEED_RESOURCE_NODE_ICON_ASSET_IDS = [
  "asset.world.resource-node.forest.compact-icon",
  "asset.world.resource-node.fireseed.fiber-grass.compact-icon",
  "asset.world.resource-node.fireseed.river-clay.compact-icon",
  "asset.world.resource-node.fireseed.flint.compact-icon",
  "asset.world.resource-node.fireseed.moss-gel.compact-icon",
  "asset.world.resource-node.fireseed.salt-crystal.compact-icon"
] as const;

const FRONTIER_RESOURCE_NODE_ICON_ASSET_IDS = [
  "asset.world.resource-node.iron-surface.compact-icon",
  "asset.world.resource-node.frontier.limestone.compact-icon",
  "asset.world.resource-node.frontier.quartz-sand.compact-icon",
  "asset.world.resource-node.frontier.sulfur-clay.compact-icon",
  "asset.world.resource-node.frontier.hardwood.compact-icon",
  "asset.world.resource-node.frontier.mineral-fiber.compact-icon"
] as const;

const STEAM_RESOURCE_NODE_ICON_ASSET_IDS = STEAM_RESOURCE_NODE_ASSET_IDS.map(
  (assetId) => `${assetId}.compact-icon`
);
const ELECTRIC_RESOURCE_NODE_ICON_ASSET_IDS =
  ELECTRIC_RESOURCE_NODE_ASSET_IDS.map((assetId) => `${assetId}.compact-icon`);
const AUTOMATION_RESOURCE_NODE_ICON_ASSET_IDS = [
  "asset.world.resource-node.automation.rare-earth-ore.compact-icon",
  "asset.world.resource-node.automation.cobalt-ore.compact-icon",
  "asset.world.resource-node.automation.lithium-brine.compact-icon",
  "asset.world.resource-node.automation.optical-crystal.compact-icon",
  "asset.world.resource-node.automation.polymer-feedstock.compact-icon"
] as const;
const PLANETARY_RESOURCE_NODE_ICON_ASSET_IDS =
  CURRENT_PLANETARY_RESOURCE_NODE_IDS.map(
    (resourceNodeId) => `asset.world.${resourceNodeId}.compact-icon`
  );
const STARSEED_RESOURCE_NODE_ICON_ASSET_IDS =
  CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
    (resourceNodeId) => `asset.world.${resourceNodeId}.compact-icon`
  );

export const CURRENT_RESOURCE_NODE_ICON_ASSET_IDS = [
  ...FIRESEED_RESOURCE_NODE_ICON_ASSET_IDS,
  ...FRONTIER_RESOURCE_NODE_ICON_ASSET_IDS,
  `${STEAM_COAL_RESOURCE_NODE_ASSET_ID}.compact-icon`,
  ...STEAM_RESOURCE_NODE_ICON_ASSET_IDS,
  `${ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID}.compact-icon`,
  ...ELECTRIC_RESOURCE_NODE_ICON_ASSET_IDS,
  `${AUTOMATION_GOLD_RESOURCE_NODE_ASSET_ID}.compact-icon`,
  ...AUTOMATION_RESOURCE_NODE_ICON_ASSET_IDS,
  ...PLANETARY_RESOURCE_NODE_ICON_ASSET_IDS,
  ...STARSEED_RESOURCE_NODE_ICON_ASSET_IDS
] as const;

const FIRESEED_WORLD_ITEM_ASSET_IDS = [
  "asset.item.wood.world",
  "asset.item.fireseed.fiber-grass.world",
  "asset.item.fireseed.river-clay.world",
  "asset.item.fireseed.flint.world",
  "asset.item.fireseed.moss-gel.world",
  "asset.item.fireseed.salt-crystal.world"
] as const;

const FRONTIER_RAW_WORLD_ITEM_ASSET_IDS = [
  "asset.item.iron-ore.world",
  "asset.item.frontier.limestone.world",
  "asset.item.frontier.quartz-sand.world",
  "asset.item.frontier.sulfur-clay.world",
  "asset.item.frontier.hardwood.world",
  "asset.item.frontier.mineral-fiber.world"
] as const;

const FRONTIER_PROCESSED_WORLD_ITEM_ASSET_IDS = [
  "asset.item.frontier.iron-plate.world",
  "asset.item.frontier.quicklime.world",
  "asset.item.frontier.glass-blank.world",
  "asset.item.frontier.sulfur-compound.world",
  "asset.item.frontier.hardwood-plank.world",
  "asset.item.frontier.woven-mineral-cloth.world",
  "asset.item.frontier.structural-frame.world",
  "asset.item.frontier.mechanical-part.world",
  "asset.item.frontier.glass-tube.world",
  "asset.item.frontier.bearing-set.world",
  "asset.item.frontier.fastener-set.world",
  "asset.item.frontier.reinforced-panel.world",
  "asset.item.frontier.pump-core.world",
  "asset.item.frontier.gear-train.world",
  "asset.item.frontier.pressure-seal.world",
  "asset.item.frontier.survey-lens.world",
  "asset.item.frontier.buffer-cassette.world",
  "asset.item.frontier.outpost-service-kit.world",
  "asset.item.frontier.settlement-beam.world",
  "asset.item.frontier.service-conduit.world",
  "asset.item.frontier.water-tank.world",
  "asset.item.frontier.roadbed-slab.world",
  "asset.item.frontier.repair-crate.world",
  "asset.item.frontier.frontier-charter.world",
  "asset.item.frontier.land-survey-map.world",
  "asset.item.frontier.workshop-permit.world",
  "asset.item.frontier.field-medicine-kit.world",
  "asset.item.frontier.settlement-archive.world"
] as const;

const STEAM_RAW_WORLD_ITEM_ASSET_IDS = [
  "asset.item.steam.tar-sand.world",
  "asset.item.steam.graphite.world",
  "asset.item.steam.sulfur-crystal.world",
  "asset.item.steam.hot-spring-brine.world",
  "asset.item.steam.iron-rich-clay.world"
] as const;

const STEAM_PROCESSED_WORLD_ITEM_ASSET_IDS = [
  "asset.item.steam.coke.world",
  "asset.item.steam.carbon-fuel.world",
  "asset.item.steam.enzyme-catalyst.world",
  "asset.item.steam.bio-carbon.world",
  "asset.item.steam.steam-oil.world",
  "asset.item.steam.refractory-brick.world",
  "asset.item.steam.pressure-vessel.world",
  "asset.item.steam.boiler-tube.world",
  "asset.item.steam.piston-ring.world",
  "asset.item.steam.steam-valve.world",
  "asset.item.steam.thermal-bearing.world",
  "asset.item.steam.insulation-felt.world",
  "asset.item.steam.steam-engine-core.world",
  "asset.item.steam.heat-exchanger.world",
  "asset.item.steam.turbine-blade.world",
  "asset.item.steam.pump-governor.world",
  "asset.item.steam.pressure-gauge.world",
  "asset.item.steam.catalytic-bed.world",
  "asset.item.steam.boiler-module.world",
  "asset.item.steam.rail-coupler.world",
  "asset.item.steam.batch-drum.world",
  "asset.item.steam.steam-process-manual.world"
] as const;

const ELECTRIC_WORLD_ITEM_ASSET_IDS = CURRENT_ELECTRIC_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.world`
);

const AUTOMATION_WORLD_ITEM_ASSET_IDS = [
  "asset.item.automation.rare-earth-ore.world",
  "asset.item.automation.cobalt-ore.world",
  "asset.item.automation.lithium-brine.world",
  "asset.item.automation.optical-crystal.world",
  "asset.item.automation.polymer-feedstock.world",
  "asset.item.automation.gold-contact.world",
  "asset.item.automation.rare-earth-magnet.world",
  "asset.item.automation.cobalt-alloy.world",
  "asset.item.automation.lithium-cell.world",
  "asset.item.automation.optical-glass.world",
  "asset.item.automation.polymer-resin.world",
  "asset.item.automation.control-circuit.world",
  "asset.item.automation.sensor-module.world",
  "asset.item.automation.servo-motor.world",
  "asset.item.automation.logic-array.world",
  "asset.item.automation.memory-wafer.world",
  "asset.item.automation.actuator-joint.world",
  "asset.item.automation.robot-chassis.world",
  "asset.item.automation.machine-vision-core.world",
  "asset.item.automation.knowledge-carrier.world",
  "asset.item.automation.control-cabinet.world",
  "asset.item.automation.data-trunk.world",
  "asset.item.automation.autonomy-protocol.world",
  "asset.item.automation.production-genome.world",
  "asset.item.automation.unattended-zone-license.world"
] as const;

const PLANETARY_WORLD_ITEM_ASSET_IDS = CURRENT_PLANETARY_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.world`
);
const STARSEED_WORLD_ITEM_ASSET_IDS = CURRENT_STARSEED_ITEM_IDS.map(
  (itemId) => `asset.${itemId}.world`
);

export const CURRENT_WORLD_ITEM_ASSET_IDS = [
  ...FIRESEED_WORLD_ITEM_ASSET_IDS,
  ...FRONTIER_RAW_WORLD_ITEM_ASSET_IDS,
  ...FRONTIER_PROCESSED_WORLD_ITEM_ASSET_IDS,
  ...STEAM_RAW_WORLD_ITEM_ASSET_IDS,
  ...STEAM_PROCESSED_WORLD_ITEM_ASSET_IDS,
  ...ELECTRIC_WORLD_ITEM_ASSET_IDS,
  ...AUTOMATION_WORLD_ITEM_ASSET_IDS,
  ...PLANETARY_WORLD_ITEM_ASSET_IDS,
  ...STARSEED_WORLD_ITEM_ASSET_IDS
] as const;

export const CURRENT_BUILD_CATALOG_BUILDING_IDS = [
  "building.extractor",
  "building.extractor.forestry",
  "building.extractor.deep-mine",
  ...CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
  "building.belt",
  ...CURRENT_SPLITTER_BUILDING_IDS,
  "building.processor.material-converter",
  "building.fireseed.torch",
  "building.fireseed.campfire",
  "building.fireseed.scouting-outpost",
  "building.fireseed.palisade-fence",
  ...CURRENT_FRONTIER_BUILDING_IDS,
  ...CURRENT_STEAM_BUILDING_IDS,
  ...CURRENT_ELECTRIC_BUILDING_IDS,
  ...CURRENT_AUTOMATION_BUILDING_IDS,
  ...CURRENT_PLANETARY_BUILDING_IDS,
  ...CURRENT_STARSEED_BUILDING_IDS
] as const;

const CURRENT_WORLD_BUILDING_IDS = new Set([
  "building.extractor",
  "building.extractor.forestry",
  "building.extractor.deep-mine",
  ...CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
  ...CURRENT_SPLITTER_BUILDING_IDS,
  "building.processor.material-converter",
  "building.fireseed.torch",
  "building.fireseed.campfire",
  "building.fireseed.scouting-outpost",
  "building.fireseed.palisade-fence",
  "building.hub",
  "settlement.mvp.outpost-01",
  ...CURRENT_FRONTIER_BUILDING_IDS,
  ...CURRENT_STEAM_BUILDING_IDS,
  ...CURRENT_ELECTRIC_BUILDING_IDS,
  ...CURRENT_AUTOMATION_BUILDING_IDS,
  ...CURRENT_PLANETARY_BUILDING_IDS,
  ...CURRENT_STARSEED_BUILDING_IDS
]);

export type CurrentVisualDensity = 1 | 2;

interface TextureFrame {
  readonly texture: Texture;
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
}

export interface CurrentResourceNodeVisual {
  readonly assetId: string;
  readonly resourceNodeId: ResourceNodeId;
  readonly body: TextureFrame;
  readonly contactShadow: TextureFrame;
}

export interface CurrentSmallIconVisual extends TextureFrame {
  readonly assetId: string;
  readonly itemId: ItemId;
}

export interface CurrentResourceNodeIconVisual extends TextureFrame {
  readonly assetId: string;
  readonly resourceNodeId: ResourceNodeId;
}

export interface CurrentWorldItemVisual extends TextureFrame {
  readonly assetId: string;
  readonly itemId: ItemId;
}

export interface CurrentBuildingIdentityVisual {
  readonly buildingId: string;
  readonly assetId: string;
  readonly footprint: readonly [number, number];
  readonly body: TextureFrame;
  readonly contactShadow: TextureFrame;
  readonly emissive: TextureFrame | null;
}

export interface CurrentBuildingCompactIconVisual extends TextureFrame {
  readonly buildingId: string;
  readonly assetId: string;
}

export interface CurrentPlayerVisualAssets {
  readonly density: CurrentVisualDensity;
  readonly registryId: "v5-current-player-visuals-v1";
  readonly resourceNodes: ReadonlyMap<ResourceNodeId, CurrentResourceNodeVisual>;
  readonly nodeIconsByResourceNodeId: ReadonlyMap<ResourceNodeId, CurrentResourceNodeIconVisual>;
  readonly smallIconsByAssetId: ReadonlyMap<string, CurrentSmallIconVisual>;
  readonly smallIconsByItemId: ReadonlyMap<ItemId, CurrentSmallIconVisual>;
  readonly worldItemsByItemId: ReadonlyMap<ItemId, CurrentWorldItemVisual>;
  readonly buildingsById: ReadonlyMap<string, CurrentBuildingIdentityVisual>;
  /** Explicit publication binding; never inferred from filenames or IDs. */
  readonly headquartersByEraId: ReadonlyMap<RuntimeEraId, CurrentBuildingIdentityVisual>;
  readonly buildingCompactIconsByBuildingId: ReadonlyMap<string, CurrentBuildingCompactIconVisual>;
}

interface LoadOptions {
  readonly registryUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly density?: CurrentVisualDensity;
}

interface AtlasReference {
  readonly path: string;
  readonly sha256: string;
  readonly size: readonly [number, number];
}

interface ResourceFrameData {
  readonly stableAssetId: string;
  readonly canonicalId: string;
  readonly outputs: Readonly<Record<"1x" | "2x", {
    readonly densityScale: number;
    readonly logicalSize: readonly [number, number];
    readonly atlasRect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
    readonly anchor: readonly [number, number];
  }>>;
}

interface BuildingWorldFrameData {
  readonly buildingId: string;
  readonly stableAssetId: string;
  readonly footprint: readonly [number, number];
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly densities: Readonly<Record<"1x" | "2x", {
    readonly densityScale: number;
    readonly atlasRect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  }>>;
}

interface SpecializedExtractorManifest {
  readonly assetRegistry: { readonly path: string; readonly sha256: string };
  readonly frameData: { readonly path: string; readonly sha256: string };
  readonly worldBody: AtlasReference;
  readonly worldShadow: AtlasReference;
  readonly catalogBody: AtlasReference;
  readonly compactIconBody: AtlasReference;
}

let currentPlayerVisualPromise: Promise<CurrentPlayerVisualAssets> | null = null;

export function loadCurrentPlayerVisualAssets(
  options: LoadOptions = {}
): Promise<CurrentPlayerVisualAssets> {
  if (hasCustomOptions(options)) return loadPlayerVisualAssets(options);
  if (!currentPlayerVisualPromise) {
    currentPlayerVisualPromise = loadPlayerVisualAssets(options);
  }
  return currentPlayerVisualPromise;
}

export function resetCurrentPlayerVisualAssetsCache(): void {
  currentPlayerVisualPromise = null;
}


async function loadPlayerVisualAssets(
  options: LoadOptions
): Promise<CurrentPlayerVisualAssets> {
  const registryUrl = options.registryUrl ?? V5_CURRENT_PLAYER_VISUALS_REGISTRY_URL;
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? preferredDensity();
  const registry = await loadCurrentPlayerVisualRegistry(registryUrl, fetchImpl);
  const [worldResourceManifestBytes, buildingManifestBytes, lightingManifestBytes,
    specializedManifestBytes, splitterManifestBytes, frontierResourceManifestBytes,
    frontierItemManifestBytes, frontierBuildingManifestBytes,
    steamResourceManifestBytes, steamItemManifestBytes,
    steamProcessedItemManifestBytes, steamBuildingManifestBytes,
    steamCoalResourceManifestBytes, electricResourceManifestBytes,
    electricItemManifestBytes, electricBuildingManifestBytes,
    automationResourceManifestBytes, automationItemManifestBytes,
    automationBuildingManifestBytes] = await Promise.all([
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.worldResourceManifestPath, registryUrl),
      WORLD_RESOURCE_MANIFEST_SHA256,
      fetchImpl,
      "world resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.buildingManifestPath, registryUrl),
      BUILDING_MANIFEST_SHA256,
      fetchImpl,
      "building identity manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.lightingBuildingManifestPath, registryUrl),
      LIGHTING_BUILDING_MANIFEST_SHA256,
      fetchImpl,
      "standalone lighting building manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.specializedExtractorManifestPath, registryUrl),
      SPECIALIZED_EXTRACTOR_MANIFEST_SHA256,
      fetchImpl,
      "specialized extractor manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.splitterManifestPath, registryUrl),
      SPLITTER_MANIFEST_SHA256,
      fetchImpl,
      "three/four-phase splitter manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.frontierResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierResources,
      fetchImpl,
      "Frontier resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.frontierItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierItems,
      fetchImpl,
      "Frontier item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.frontierBuildingManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierBuildings,
      fetchImpl,
      "Frontier building manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.steamResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamResources,
      fetchImpl,
      "Steam resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.steamRawItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamRawItems,
      fetchImpl,
      "Steam raw-item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(
        registry.steamProcessedItemManifestPath,
        registryUrl
      ),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamProcessedItems,
      fetchImpl,
      "Steam processed-item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.steamBuildingManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamBuildings,
      fetchImpl,
      "Steam building manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(
        registry.steamCoalResourceManifestPath,
        registryUrl
      ),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamCoalResource,
      fetchImpl,
      "Steam external coal resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.electricResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricResources,
      fetchImpl,
      "Electric resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.electricItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricItems,
      fetchImpl,
      "Electric item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.electricBuildingManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricBuildings,
      fetchImpl,
      "Electric building manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.automationResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationResources,
      fetchImpl,
      "Automation resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.automationItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationItems,
      fetchImpl,
      "Automation item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.automationBuildingManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationBuildings,
      fetchImpl,
      "Automation building manifest"
    )
  ]);
  const resourceManifest = parseWorldResourceManifest(worldResourceManifestBytes, density);
  const buildingManifest = parseBuildingManifest(buildingManifestBytes, density);
  const lightingManifest = parseLightingBuildingManifest(lightingManifestBytes);
  const specializedManifest = parseSpecializedExtractorManifest(
    specializedManifestBytes,
    density
  );
  const splitterManifest = parseSplitterManifest(splitterManifestBytes, density);
  const frontierResourceManifest = parseFrontierResourceManifest(
    frontierResourceManifestBytes
  );
  const frontierItemManifest = parseFrontierItemManifest(frontierItemManifestBytes);
  const frontierBuildingManifest = parseFrontierBuildingManifest(
    frontierBuildingManifestBytes
  );
  const steamResourceManifest = parseSteamResourceManifest(
    steamResourceManifestBytes
  );
  const steamItemManifest = parseSteamItemManifest(steamItemManifestBytes);
  const steamProcessedItemManifest = parseSteamProcessedItemManifest(
    steamProcessedItemManifestBytes
  );
  const steamBuildingManifest = parseSteamBuildingManifest(
    steamBuildingManifestBytes
  );
  const steamCoalResourceManifest = parseSteamCoalResourceManifest(
    steamCoalResourceManifestBytes,
    density
  );
  const electricResourceManifest = parseElectricResourceManifest(
    electricResourceManifestBytes
  );
  const electricItemManifest = parseElectricItemManifest(electricItemManifestBytes);
  const electricBuildingManifest = parseElectricBuildingManifest(
    electricBuildingManifestBytes
  );
  const automationResourceManifest = parseAutomationResourceManifest(
    automationResourceManifestBytes
  );
  const automationItemManifest = parseAutomationItemManifest(
    automationItemManifestBytes
  );
  const automationBuildingManifest = parseAutomationBuildingManifest(
    automationBuildingManifestBytes
  );
  const [nodeFrameDataBytes, shadowFrameDataBytes, nodeIconFrameDataBytes,
    iconFrameDataBytes,
    rawItemFrameDataBytes, buildingFrameDataBytes, lightingFrameDataBytes,
    specializedRegistryBytes, specializedFrameDataBytes,
    splitterRegistryBytes, splitterFrameDataBytes] =
    await Promise.all([
      fetchVerified(
        resolveV5RuntimeAssetUrl(resourceManifest.nodeFrameData.path, registryUrl),
        resourceManifest.nodeFrameData.sha256,
        fetchImpl,
        "resource-node frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(resourceManifest.shadowFrameData.path, registryUrl),
        resourceManifest.shadowFrameData.sha256,
        fetchImpl,
        "resource-node shadow frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(resourceManifest.nodeIconFrameData.path, registryUrl),
        resourceManifest.nodeIconFrameData.sha256,
        fetchImpl,
        "resource-node compact-icon frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(resourceManifest.iconFrameData.path, registryUrl),
        resourceManifest.iconFrameData.sha256,
        fetchImpl,
        "small-icon frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(resourceManifest.rawItemFrameData.path, registryUrl),
        resourceManifest.rawItemFrameData.sha256,
        fetchImpl,
        "world-item frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(buildingManifest.frameData.path, registryUrl),
        buildingManifest.frameData.sha256,
        fetchImpl,
        "building identity frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(lightingManifest.frameData.path, registryUrl),
        lightingManifest.frameData.sha256,
        fetchImpl,
        "standalone lighting building frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(specializedManifest.assetRegistry.path, registryUrl),
        specializedManifest.assetRegistry.sha256,
        fetchImpl,
        "specialized extractor asset registry"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(specializedManifest.frameData.path, registryUrl),
        specializedManifest.frameData.sha256,
        fetchImpl,
        "specialized extractor frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(splitterManifest.assetRegistry.path, registryUrl),
        splitterManifest.assetRegistry.sha256,
        fetchImpl,
        "three/four-phase splitter asset registry"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(splitterManifest.frameData.path, registryUrl),
        splitterManifest.frameData.sha256,
        fetchImpl,
        "three/four-phase splitter frame data"
      )
    ]);
  const frontierResourceFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      frontierResourceManifest,
      registryUrl,
      fetchImpl,
      "Frontier resource"
    )
  );
  const frontierItemFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      frontierItemManifest,
      registryUrl,
      fetchImpl,
      "Frontier item"
    )
  );
  const frontierBuildingFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      frontierBuildingManifest,
      registryUrl,
      fetchImpl,
      "Frontier building"
    )
  );
  const steamResourceFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      steamResourceManifest,
      registryUrl,
      fetchImpl,
      "Steam resource"
    )
  );
  const steamItemFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      steamItemManifest,
      registryUrl,
      fetchImpl,
      "Steam raw item"
    )
  );
  const steamProcessedItemFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      steamProcessedItemManifest,
      registryUrl,
      fetchImpl,
      "Steam processed item"
    )
  );
  const steamBuildingFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      steamBuildingManifest,
      registryUrl,
      fetchImpl,
      "Steam building"
    )
  );
  const electricResourceFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      electricResourceManifest,
      registryUrl,
      fetchImpl,
      "Electric resource"
    )
  );
  const electricItemFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      electricItemManifest,
      registryUrl,
      fetchImpl,
      "Electric item"
    )
  );
  const electricBuildingFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      electricBuildingManifest,
      registryUrl,
      fetchImpl,
      "Electric building"
    )
  );
  const automationResourceFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      automationResourceManifest,
      registryUrl,
      fetchImpl,
      "Automation resource"
    )
  );
  const automationItemFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      automationItemManifest,
      registryUrl,
      fetchImpl,
      "Automation item"
    )
  );
  const automationBuildingFrameDataBytes = await Promise.all(
    frontierFrameDataRequests(
      automationBuildingManifest,
      registryUrl,
      fetchImpl,
      "Automation building"
    )
  );
  const [steamCoalFrameDataBytes, steamCoalIconFrameDataBytes] =
    await Promise.all([
      fetchVerified(
        resolveV5RuntimeAssetUrl(
          steamCoalResourceManifest.frameData.path,
          registryUrl
        ),
        steamCoalResourceManifest.frameData.sha256,
        fetchImpl,
        "Steam coal resource frame data"
      ),
      fetchVerified(
        resolveV5RuntimeAssetUrl(
          steamCoalResourceManifest.compactIconFrameData.path,
          registryUrl
        ),
        steamCoalResourceManifest.compactIconFrameData.sha256,
        fetchImpl,
        "Steam coal compact-icon frame data"
      )
    ]);
  if (frontierResourceFrameDataBytes.length !== 5 ||
      frontierItemFrameDataBytes.length !== 2 ||
      frontierBuildingFrameDataBytes.length !== 5 ||
      steamResourceFrameDataBytes.length !== 3 ||
      steamItemFrameDataBytes.length !== 2 ||
      steamProcessedItemFrameDataBytes.length !== 2 ||
      steamBuildingFrameDataBytes.length !== 5 ||
      electricResourceFrameDataBytes.length !== 3 ||
      electricItemFrameDataBytes.length !== 2 ||
      electricBuildingFrameDataBytes.length !== 5 ||
      automationResourceFrameDataBytes.length !== 3 ||
      automationItemFrameDataBytes.length !== 2 ||
      automationBuildingFrameDataBytes.length !== 3) {
    throw new Error("current frame-data publication is incomplete");
  }
  const [frontierNodeFrameDataBytes, frontierShadowFrameDataBytes,
    frontierNodeIconFrameDataBytes, frontierRawIconFrameDataBytes,
    frontierRawItemFrameDataBytes] = frontierResourceFrameDataBytes;
  const [frontierProcessedIconFrameDataBytes,
    frontierProcessedItemFrameDataBytes] = frontierItemFrameDataBytes;
  const [frontierBuildingBodyFrameDataBytes,
    frontierBuildingShadowFrameDataBytes,
    frontierBuildingEmissiveFrameDataBytes,
    frontierBuildingCatalogFrameDataBytes,
    frontierBuildingIconFrameDataBytes] = frontierBuildingFrameDataBytes;
  const [steamNodeFrameDataBytes, steamShadowFrameDataBytes,
    steamNodeIconFrameDataBytes] = steamResourceFrameDataBytes;
  const [steamWorldItemFrameDataBytes,
    steamRawIconFrameDataBytes] = steamItemFrameDataBytes;
  const [steamProcessedIconFrameDataBytes,
    steamProcessedWorldItemFrameDataBytes] = steamProcessedItemFrameDataBytes;
  const [steamBuildingBodyFrameDataBytes,
    steamBuildingShadowFrameDataBytes,
    steamBuildingEmissiveFrameDataBytes,
    steamBuildingCatalogFrameDataBytes,
    steamBuildingIconFrameDataBytes] = steamBuildingFrameDataBytes;
  const [electricNodeFrameDataBytes, electricShadowFrameDataBytes,
    electricNodeIconFrameDataBytes] = electricResourceFrameDataBytes;
  const [electricWorldItemFrameDataBytes,
    electricIconFrameDataBytes] = electricItemFrameDataBytes;
  const [electricBuildingBodyFrameDataBytes,
    electricBuildingShadowFrameDataBytes,
    electricBuildingEmissiveFrameDataBytes,
    electricBuildingCatalogFrameDataBytes,
    electricBuildingIconFrameDataBytes] = electricBuildingFrameDataBytes;
  const [automationNodeFrameDataBytes, automationShadowFrameDataBytes,
    automationNodeIconFrameDataBytes] = automationResourceFrameDataBytes;
  const [automationWorldItemFrameDataBytes,
    automationIconFrameDataBytes] = automationItemFrameDataBytes;
  const [automationBuildingBodyFrameDataBytes,
    automationBuildingShadowFrameDataBytes,
    automationBuildingCatalogFrameDataBytes] = automationBuildingFrameDataBytes;
  if (!frontierNodeFrameDataBytes || !frontierShadowFrameDataBytes ||
      !frontierNodeIconFrameDataBytes || !frontierRawIconFrameDataBytes ||
      !frontierRawItemFrameDataBytes || !frontierProcessedIconFrameDataBytes ||
      !frontierProcessedItemFrameDataBytes || !frontierBuildingBodyFrameDataBytes ||
      !frontierBuildingShadowFrameDataBytes ||
      !frontierBuildingEmissiveFrameDataBytes ||
      !frontierBuildingCatalogFrameDataBytes ||
      !frontierBuildingIconFrameDataBytes || !steamNodeFrameDataBytes ||
      !steamShadowFrameDataBytes || !steamNodeIconFrameDataBytes ||
      !steamWorldItemFrameDataBytes || !steamRawIconFrameDataBytes ||
      !steamProcessedIconFrameDataBytes ||
      !steamProcessedWorldItemFrameDataBytes ||
      !steamBuildingBodyFrameDataBytes ||
      !steamBuildingShadowFrameDataBytes ||
      !steamBuildingEmissiveFrameDataBytes ||
      !steamBuildingCatalogFrameDataBytes ||
      !steamBuildingIconFrameDataBytes ||
      !electricNodeFrameDataBytes || !electricShadowFrameDataBytes ||
      !electricNodeIconFrameDataBytes || !electricWorldItemFrameDataBytes ||
      !electricIconFrameDataBytes || !electricBuildingBodyFrameDataBytes ||
      !electricBuildingShadowFrameDataBytes ||
      !electricBuildingEmissiveFrameDataBytes ||
      !electricBuildingCatalogFrameDataBytes ||
      !electricBuildingIconFrameDataBytes ||
      !automationNodeFrameDataBytes || !automationShadowFrameDataBytes ||
      !automationNodeIconFrameDataBytes ||
      !automationWorldItemFrameDataBytes || !automationIconFrameDataBytes ||
      !automationBuildingBodyFrameDataBytes ||
      !automationBuildingShadowFrameDataBytes ||
      !automationBuildingCatalogFrameDataBytes ||
      !steamCoalFrameDataBytes || !steamCoalIconFrameDataBytes) {
    throw new Error("current frame-data publication is incomplete");
  }
  const nodes = parseNativeRoleFrameData(
    nodeFrameDataBytes, WORLD_RESOURCE_MANIFEST_ID, "world-nodes",
    FIRESEED_RESOURCE_NODE_ASSET_IDS, "resourceNodeId", density
  );
  const shadows = parseNativeRoleFrameData(
    shadowFrameDataBytes, WORLD_RESOURCE_MANIFEST_ID, "world-contact-shadows",
    FIRESEED_RESOURCE_NODE_ASSET_IDS.map((id) => `${id}.contact-shadow`),
    "resourceNodeId", density
  );
  const icons = parseNativeRoleFrameData(
    iconFrameDataBytes, WORLD_RESOURCE_MANIFEST_ID, "compact-icons",
    FIRESEED_SMALL_ICON_ASSET_IDS, "itemId", density
  );
  const nodeIcons = parseNativeRoleFrameData(
    nodeIconFrameDataBytes, WORLD_RESOURCE_MANIFEST_ID, "node-compact-icons",
    FIRESEED_RESOURCE_NODE_ICON_ASSET_IDS, "resourceNodeId", density
  );
  const worldItems = parseNativeRoleFrameData(
    rawItemFrameDataBytes, WORLD_RESOURCE_MANIFEST_ID, "raw-items",
    FIRESEED_WORLD_ITEM_ASSET_IDS, "itemId", density
  );
  const frontierNodes = parseNativeRoleFrameData(
    frontierNodeFrameDataBytes, FRONTIER_RESOURCE_MANIFEST_ID, "world-nodes",
    frontierResourceManifest.nodeAssetIds, "resourceNodeId", density
  );
  const frontierShadows = parseNativeRoleFrameData(
    frontierShadowFrameDataBytes, FRONTIER_RESOURCE_MANIFEST_ID,
    "world-contact-shadows", frontierResourceManifest.shadowAssetIds,
    "resourceNodeId", density
  );
  const frontierRawIcons = parseNativeRoleFrameData(
    frontierRawIconFrameDataBytes, FRONTIER_RESOURCE_MANIFEST_ID, "compact-icons",
    frontierResourceManifest.itemIconAssetIds, "itemId", density
  );
  const frontierNodeIcons = parseNativeRoleFrameData(
    frontierNodeIconFrameDataBytes, FRONTIER_RESOURCE_MANIFEST_ID,
    "node-compact-icons", frontierResourceManifest.nodeIconAssetIds,
    "resourceNodeId", density
  );
  const frontierRawItems = parseNativeRoleFrameData(
    frontierRawItemFrameDataBytes, FRONTIER_RESOURCE_MANIFEST_ID, "raw-items",
    frontierResourceManifest.itemWorldAssetIds, "itemId", density
  );
  const frontierProcessedIcons = parseNativeRoleFrameData(
    frontierProcessedIconFrameDataBytes, FRONTIER_ITEM_MANIFEST_ID,
    "compact-icons", frontierItemManifest.iconAssetIds, "itemId", density
  );
  const frontierProcessedItems = parseNativeRoleFrameData(
    frontierProcessedItemFrameDataBytes, FRONTIER_ITEM_MANIFEST_ID,
    "world-items", frontierItemManifest.worldAssetIds, "itemId", density
  );
  const steamNodes = parseNativeRoleFrameData(
    steamNodeFrameDataBytes, STEAM_RESOURCE_MANIFEST_ID, "body",
    steamResourceManifest.nodeAssetIds, "resourceNodeId", density
  );
  const steamShadows = parseNativeRoleFrameData(
    steamShadowFrameDataBytes, STEAM_RESOURCE_MANIFEST_ID, "contact-shadow",
    steamResourceManifest.shadowAssetIds, "resourceNodeId", density
  );
  const steamNodeIcons = parseNativeRoleFrameData(
    steamNodeIconFrameDataBytes, STEAM_RESOURCE_MANIFEST_ID, "compact-icons",
    steamResourceManifest.nodeIconAssetIds, "resourceNodeId", density
  );
  const steamWorldItems = parseNativeRoleFrameData(
    steamWorldItemFrameDataBytes, STEAM_ITEM_MANIFEST_ID, "world-items",
    steamItemManifest.worldAssetIds, "itemId", density
  );
  const steamRawIcons = parseNativeRoleFrameData(
    steamRawIconFrameDataBytes, STEAM_ITEM_MANIFEST_ID, "compact-icons",
    steamItemManifest.iconAssetIds, "itemId", density
  );
  const steamProcessedIcons = parseNativeRoleFrameData(
    steamProcessedIconFrameDataBytes, STEAM_PROCESSED_ITEM_MANIFEST_ID,
    "compact-icons", steamProcessedItemManifest.iconAssetIds, "itemId", density
  );
  const steamProcessedItems = parseNativeRoleFrameData(
    steamProcessedWorldItemFrameDataBytes, STEAM_PROCESSED_ITEM_MANIFEST_ID,
    "world-items", steamProcessedItemManifest.worldAssetIds, "itemId", density
  );
  const electricNodes = parseNativeRoleFrameData(
    electricNodeFrameDataBytes, ELECTRIC_RESOURCE_MANIFEST_ID, "body",
    electricResourceManifest.nodeAssetIds, "resourceNodeId", density
  );
  const electricShadows = parseNativeRoleFrameData(
    electricShadowFrameDataBytes, ELECTRIC_RESOURCE_MANIFEST_ID, "contact-shadow",
    electricResourceManifest.shadowAssetIds, "resourceNodeId", density
  );
  const electricNodeIcons = parseNativeRoleFrameData(
    electricNodeIconFrameDataBytes, ELECTRIC_RESOURCE_MANIFEST_ID, "compact-icons",
    electricResourceManifest.nodeIconAssetIds, "resourceNodeId", density
  );
  const electricWorldItems = parseNativeRoleFrameData(
    electricWorldItemFrameDataBytes, ELECTRIC_ITEM_MANIFEST_ID, "world-items",
    electricItemManifest.worldAssetIds, "itemId", density
  );
  const electricIcons = parseNativeRoleFrameData(
    electricIconFrameDataBytes, ELECTRIC_ITEM_MANIFEST_ID, "compact-icons",
    electricItemManifest.iconAssetIds, "itemId", density
  );
  const automationNodes = parseAutomationNativeRoleFrameData(
    automationNodeFrameDataBytes,
    AUTOMATION_RESOURCE_MANIFEST_ID,
    "body",
    automationResourceManifest.nodeAssetIds,
    "resourceNodeId",
    density
  );
  const automationShadows = parseAutomationNativeRoleFrameData(
    automationShadowFrameDataBytes,
    AUTOMATION_RESOURCE_MANIFEST_ID,
    "contact-shadow",
    automationResourceManifest.shadowAssetIds,
    "resourceNodeId",
    density
  );
  const automationNodeIcons = parseAutomationNativeRoleFrameData(
    automationNodeIconFrameDataBytes,
    AUTOMATION_RESOURCE_MANIFEST_ID,
    "compact-icons",
    automationResourceManifest.nodeIconAssetIds,
    "resourceNodeId",
    density
  );
  const automationWorldItems = parseAutomationNativeRoleFrameData(
    automationWorldItemFrameDataBytes,
    AUTOMATION_ITEM_MANIFEST_ID,
    "world-items",
    automationItemManifest.worldAssetIds,
    "itemId",
    density
  );
  const automationIcons = parseAutomationNativeRoleFrameData(
    automationIconFrameDataBytes,
    AUTOMATION_ITEM_MANIFEST_ID,
    "compact-icons",
    automationItemManifest.iconAssetIds,
    "itemId",
    density
  );
  const steamCoalFrames = parseWorldResourceFrameData(
    steamCoalFrameDataBytes,
    LATER_ERA_RESOURCE_NODE_ASSET_IDS
  );
  if (!sameStringOrder(
    steamCoalFrames.map(({ canonicalId }) => canonicalId),
    LATER_ERA_RESOURCE_NODE_IDS
  )) {
    throw new Error("Steam coal resource-node mapping is invalid");
  }
  const steamCoalFrame = steamCoalFrames[0]!;
  const steamCoalShadowFrame: ResourceFrameData = {
    ...steamCoalFrame,
    stableAssetId: `${STEAM_COAL_RESOURCE_NODE_ASSET_ID}.contact-shadow`
  };
  const steamCoalIconFrame = parseSteamCoalResourceIconFrameData(
    steamCoalIconFrameDataBytes
  )[0]!;
  const electricCopperFrame = steamCoalFrames[2]!;
  const electricCopperShadowFrame: ResourceFrameData = {
    ...electricCopperFrame,
    stableAssetId: `${ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID}.contact-shadow`
  };
  const electricCopperIconFrame = parseSteamCoalResourceIconFrameData(
    steamCoalIconFrameDataBytes
  )[2]!;
  const automationGoldFrame = steamCoalFrames[3]!;
  const automationGoldShadowFrame: ResourceFrameData = {
    ...automationGoldFrame,
    stableAssetId: `${AUTOMATION_GOLD_RESOURCE_NODE_ASSET_ID}.contact-shadow`
  };
  const automationGoldIconFrame = parseSteamCoalResourceIconFrameData(
    steamCoalIconFrameDataBytes
  )[3]!;
  const frontierBuildingRoles = parseFrontierBuildingRoles(
    frontierBuildingManifest,
    {
      body: frontierBuildingBodyFrameDataBytes,
      shadow: frontierBuildingShadowFrameDataBytes,
      emissive: frontierBuildingEmissiveFrameDataBytes,
      catalog: frontierBuildingCatalogFrameDataBytes,
      icon: frontierBuildingIconFrameDataBytes
    },
    density
  );
  const frontierBuildingFrames = combineFrontierBuildingFrames(
    frontierBuildingManifest,
    frontierBuildingRoles
  );
  const steamBuildingRoles = parseBuildingRoles(
    steamBuildingManifest,
    STEAM_BUILDING_MANIFEST_ID,
    "Steam",
    {
      body: steamBuildingBodyFrameDataBytes,
      shadow: steamBuildingShadowFrameDataBytes,
      emissive: steamBuildingEmissiveFrameDataBytes,
      catalog: steamBuildingCatalogFrameDataBytes,
      icon: steamBuildingIconFrameDataBytes
    },
    density
  );
  const steamBuildingFrames = combinePublishedBuildingFrames(
    steamBuildingManifest,
    steamBuildingRoles,
    "Steam"
  );
  const electricBuildingRoles = parseBuildingRoles(
    electricBuildingManifest,
    ELECTRIC_BUILDING_MANIFEST_ID,
    "Electric",
    {
      body: electricBuildingBodyFrameDataBytes,
      shadow: electricBuildingShadowFrameDataBytes,
      emissive: electricBuildingEmissiveFrameDataBytes,
      catalog: electricBuildingCatalogFrameDataBytes,
      icon: electricBuildingIconFrameDataBytes
    },
    density
  );
  const electricBuildingFrames = combinePublishedBuildingFrames(
    electricBuildingManifest,
    electricBuildingRoles,
    "Electric"
  );
  const automationBuildingRoles = parseAutomationBuildingRoles(
    automationBuildingManifest,
    automationBuildingBodyFrameDataBytes,
    automationBuildingShadowFrameDataBytes,
    density
  );
  const automationBuildingFrames = combineAutomationBuildingFrames(
    automationBuildingManifest,
    automationBuildingRoles
  );
  const [nodeBody, nodeShadow, nodeIconBody, iconBody, rawItemBody,
    buildingBody, buildingShadow, buildingEmissive,
    specializedBody, specializedShadow, specializedIconBody,
    splitterBody, splitterShadow, splitterIconBody,
    frontierNodeBody, frontierNodeShadow, frontierNodeIconBody,
    frontierRawIconBody, frontierRawItemBody,
    frontierProcessedIconBody, frontierProcessedItemBody,
    frontierBuildingBody, frontierBuildingShadow, frontierBuildingEmissive,
    frontierBuildingIconBody, steamNodeBody, steamNodeShadow,
    steamNodeIconBody, steamRawIconBody, steamWorldItemBody,
    steamProcessedIconBody, steamProcessedWorldItemBody,
    steamBuildingBody, steamBuildingShadow, steamBuildingEmissive,
    steamBuildingIconBody,
    steamCoalBody, steamCoalShadow, steamCoalIconBody,
    electricNodeBody, electricNodeShadow, electricNodeIconBody,
    electricIconBody, electricWorldItemBody,
    electricBuildingBody, electricBuildingShadow, electricBuildingEmissive,
    electricBuildingIconBody,
    automationNodeBody, automationNodeShadow, automationNodeIconBody,
    automationIconBody, automationWorldItemBody,
    automationBuildingBody, automationBuildingShadow] = await Promise.all([
      loadAtlas(nodes.atlas, registryUrl, fetchImpl, "resource-node body"),
      loadAtlas(shadows.atlas, registryUrl, fetchImpl, "resource-node shadow"),
      loadAtlas(nodeIcons.atlas, registryUrl, fetchImpl, "resource-node compact icon"),
      loadAtlas(icons.atlas, registryUrl, fetchImpl, "small-icon body"),
      loadAtlas(worldItems.atlas, registryUrl, fetchImpl, "world-item body"),
      loadAtlas(buildingManifest.worldBody, registryUrl, fetchImpl, "building identity body"),
      loadAtlas(buildingManifest.worldShadow, registryUrl, fetchImpl, "building identity shadow"),
      loadAtlas(buildingManifest.worldEmissive, registryUrl, fetchImpl, "building identity emissive"),
      loadAtlas(specializedManifest.worldBody, registryUrl, fetchImpl, "specialized extractor body"),
      loadAtlas(
        specializedManifest.worldShadow,
        registryUrl,
        fetchImpl,
        "specialized extractor contact shadow"
      ),
      loadAtlas(
        specializedManifest.compactIconBody,
        registryUrl,
        fetchImpl,
        "specialized extractor compact icon"
      ),
      loadAtlas(splitterManifest.worldBody, registryUrl, fetchImpl, "splitter body"),
      loadAtlas(
        splitterManifest.worldShadow,
        registryUrl,
        fetchImpl,
        "splitter contact shadow"
      ),
      loadAtlas(
        splitterManifest.compactIconBody,
        registryUrl,
        fetchImpl,
        "splitter compact icon"
      ),
      loadAtlas(frontierNodes.atlas, registryUrl, fetchImpl, "Frontier resource body"),
      loadAtlas(frontierShadows.atlas, registryUrl, fetchImpl,
        "Frontier resource contact shadow"),
      loadAtlas(frontierNodeIcons.atlas, registryUrl, fetchImpl,
        "Frontier resource compact icon"),
      loadAtlas(frontierRawIcons.atlas, registryUrl, fetchImpl,
        "Frontier raw item icon"),
      loadAtlas(frontierRawItems.atlas, registryUrl, fetchImpl,
        "Frontier raw world item"),
      loadAtlas(frontierProcessedIcons.atlas, registryUrl, fetchImpl,
        "Frontier processed item icon"),
      loadAtlas(frontierProcessedItems.atlas, registryUrl, fetchImpl,
        "Frontier processed world item"),
      loadAtlas(frontierBuildingRoles.body.atlas, registryUrl, fetchImpl,
        "Frontier building body"),
      loadAtlas(frontierBuildingRoles.shadow.atlas, registryUrl, fetchImpl,
        "Frontier building contact shadow"),
      loadAtlas(frontierBuildingRoles.emissive.atlas, registryUrl, fetchImpl,
        "Frontier building emissive"),
      loadAtlas(frontierBuildingRoles.icon.atlas, registryUrl, fetchImpl,
        "Frontier building compact icon"
      ),
      loadAtlas(steamNodes.atlas, registryUrl, fetchImpl, "Steam resource body"),
      loadAtlas(steamShadows.atlas, registryUrl, fetchImpl,
        "Steam resource contact shadow"),
      loadAtlas(steamNodeIcons.atlas, registryUrl, fetchImpl,
        "Steam resource compact icon"),
      loadAtlas(steamRawIcons.atlas, registryUrl, fetchImpl,
        "Steam raw item icon"),
      loadAtlas(steamWorldItems.atlas, registryUrl, fetchImpl,
        "Steam raw world item"
      ),
      loadAtlas(steamProcessedIcons.atlas, registryUrl, fetchImpl,
        "Steam processed item icon"),
      loadAtlas(steamProcessedItems.atlas, registryUrl, fetchImpl,
        "Steam processed world item"),
      loadAtlas(steamBuildingRoles.body.atlas, registryUrl, fetchImpl,
        "Steam building body"),
      loadAtlas(steamBuildingRoles.shadow.atlas, registryUrl, fetchImpl,
        "Steam building contact shadow"),
      loadAtlas(steamBuildingRoles.emissive.atlas, registryUrl, fetchImpl,
        "Steam building emissive"),
      loadAtlas(steamBuildingRoles.icon.atlas, registryUrl, fetchImpl,
        "Steam building compact icon"),
      loadAtlas(
        steamCoalResourceManifest.body,
        registryUrl,
        fetchImpl,
        "Steam coal resource body"
      ),
      loadAtlas(
        steamCoalResourceManifest.shadow,
        registryUrl,
        fetchImpl,
        "Steam coal resource contact shadow"
      ),
      loadAtlas(
        steamCoalResourceManifest.compactIcon,
        registryUrl,
        fetchImpl,
        "Steam coal resource compact icon"
      ),
      loadAtlas(electricNodes.atlas, registryUrl, fetchImpl,
        "Electric resource body"),
      loadAtlas(electricShadows.atlas, registryUrl, fetchImpl,
        "Electric resource contact shadow"),
      loadAtlas(electricNodeIcons.atlas, registryUrl, fetchImpl,
        "Electric resource compact icon"),
      loadAtlas(electricIcons.atlas, registryUrl, fetchImpl,
        "Electric item icon"),
      loadAtlas(electricWorldItems.atlas, registryUrl, fetchImpl,
        "Electric world item"),
      loadAtlas(electricBuildingRoles.body.atlas, registryUrl, fetchImpl,
        "Electric building body"),
      loadAtlas(electricBuildingRoles.shadow.atlas, registryUrl, fetchImpl,
        "Electric building contact shadow"),
      loadAtlas(electricBuildingRoles.emissive.atlas, registryUrl, fetchImpl,
        "Electric building emissive"),
      loadAtlas(electricBuildingRoles.icon.atlas, registryUrl, fetchImpl,
        "Electric building compact icon"
      ),
      loadAtlas(automationNodes.atlas, registryUrl, fetchImpl,
        "Automation resource body"),
      loadAtlas(automationShadows.atlas, registryUrl, fetchImpl,
        "Automation resource contact shadow"),
      loadAtlas(automationNodeIcons.atlas, registryUrl, fetchImpl,
        "Automation resource compact icon"),
      loadAtlas(automationIcons.atlas, registryUrl, fetchImpl,
        "Automation item icon"),
      loadAtlas(automationWorldItems.atlas, registryUrl, fetchImpl,
        "Automation world item"),
      loadAtlas(automationBuildingRoles.body.atlas, registryUrl, fetchImpl,
        "Automation building body"),
      loadAtlas(automationBuildingRoles.shadow.atlas, registryUrl, fetchImpl,
        "Automation building contact shadow"
      )
    ]);
  const buildingFrameData = parseBuildingFrameData(buildingFrameDataBytes);
  const specializedFrames = parseCurrentSpecializedExtractorPublication(
    specializedRegistryBytes,
    specializedFrameDataBytes
  );
  const splitterFrames = parseCurrentSplitterPublication(
    splitterRegistryBytes,
    splitterFrameDataBytes
  );
  const resourceNodes = new Map<ResourceNodeId, CurrentResourceNodeVisual>();
  for (const [index, frame] of nodes.frames.entries()) {
    const shadowFrame = shadows.frames[index];
    if (!shadowFrame || shadowFrame.canonicalId !== frame.canonicalId) {
      throw new Error(`resource-node shadow mapping is invalid: ${frame.canonicalId}`);
    }
    const body = textureFrame(nodeBody, frame, density, 1);
    const contactShadow = textureFrame(nodeShadow, shadowFrame, density, 1);
    resourceNodes.set(frame.canonicalId as ResourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId: frame.canonicalId as ResourceNodeId,
      body,
      contactShadow
    });
  }
  for (const [index, frame] of frontierNodes.frames.entries()) {
    const shadowFrame = frontierShadows.frames[index];
    if (!shadowFrame || shadowFrame.canonicalId !== frame.canonicalId) {
      throw new Error(`Frontier resource-node shadow mapping is invalid: ${frame.canonicalId}`);
    }
    resourceNodes.set(frame.canonicalId as ResourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId: frame.canonicalId as ResourceNodeId,
      body: textureFrame(frontierNodeBody, frame, density, 1),
      contactShadow: textureFrame(frontierNodeShadow, shadowFrame, density, 1)
    });
  }
  for (const [index, frame] of steamNodes.frames.entries()) {
    const shadowFrame = steamShadows.frames[index];
    if (!shadowFrame || shadowFrame.canonicalId !== frame.canonicalId) {
      throw new Error(`Steam resource-node shadow mapping is invalid: ${frame.canonicalId}`);
    }
    resourceNodes.set(frame.canonicalId as ResourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId: frame.canonicalId as ResourceNodeId,
      body: textureFrame(steamNodeBody, frame, density, 1),
      contactShadow: textureFrame(steamNodeShadow, shadowFrame, density, 1)
    });
  }
  resourceNodes.set(steamCoalFrame.canonicalId as ResourceNodeId, {
    assetId: steamCoalFrame.stableAssetId,
    resourceNodeId: steamCoalFrame.canonicalId as ResourceNodeId,
    body: textureFrame(steamCoalBody, steamCoalFrame, density, 1),
    contactShadow: textureFrame(
      steamCoalShadow,
      steamCoalShadowFrame,
      density,
      1
    )
  });
  for (const [index, frame] of electricNodes.frames.entries()) {
    const shadowFrame = electricShadows.frames[index];
    if (!shadowFrame || shadowFrame.canonicalId !== frame.canonicalId) {
      throw new Error(`Electric resource-node shadow mapping is invalid: ${frame.canonicalId}`);
    }
    resourceNodes.set(frame.canonicalId as ResourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId: frame.canonicalId as ResourceNodeId,
      body: textureFrame(electricNodeBody, frame, density, 1),
      contactShadow: textureFrame(electricNodeShadow, shadowFrame, density, 1)
    });
  }
  resourceNodes.set(electricCopperFrame.canonicalId as ResourceNodeId, {
    assetId: electricCopperFrame.stableAssetId,
    resourceNodeId: electricCopperFrame.canonicalId as ResourceNodeId,
    body: textureFrame(steamCoalBody, electricCopperFrame, density, 1),
    contactShadow: textureFrame(
      steamCoalShadow,
      electricCopperShadowFrame,
      density,
      1
    )
  });
  for (const [index, frame] of automationNodes.frames.entries()) {
    const shadowFrame = automationShadows.frames[index];
    if (!shadowFrame || shadowFrame.canonicalId !== frame.canonicalId) {
      throw new Error(
        `Automation resource-node shadow mapping is invalid: ${frame.canonicalId}`
      );
    }
    resourceNodes.set(frame.canonicalId as ResourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId: frame.canonicalId as ResourceNodeId,
      body: textureFrame(automationNodeBody, frame, density, 1),
      contactShadow: textureFrame(
        automationNodeShadow,
        shadowFrame,
        density,
        1
      )
    });
  }
  resourceNodes.set(automationGoldFrame.canonicalId as ResourceNodeId, {
    assetId: automationGoldFrame.stableAssetId,
    resourceNodeId: automationGoldFrame.canonicalId as ResourceNodeId,
    body: textureFrame(steamCoalBody, automationGoldFrame, density, 1),
    contactShadow: textureFrame(
      steamCoalShadow,
      automationGoldShadowFrame,
      density,
      1
    )
  });
  const smallIconsByAssetId = new Map<string, CurrentSmallIconVisual>();
  const smallIconsByItemId = new Map<ItemId, CurrentSmallIconVisual>();
  for (const frame of icons.frames) {
    const visual = {
      assetId: frame.stableAssetId,
      itemId: frame.canonicalId as ItemId,
      ...textureFrame(iconBody, frame, density, 1)
    } satisfies CurrentSmallIconVisual;
    smallIconsByAssetId.set(visual.assetId, visual);
    smallIconsByItemId.set(visual.itemId, visual);
  }
  for (const [frames, atlas] of [
    [frontierRawIcons.frames, frontierRawIconBody],
    [frontierProcessedIcons.frames, frontierProcessedIconBody],
    [steamRawIcons.frames, steamRawIconBody],
    [steamProcessedIcons.frames, steamProcessedIconBody],
    [electricIcons.frames, electricIconBody],
    [automationIcons.frames, automationIconBody]
  ] as const) {
    for (const frame of frames) {
      const visual = {
        assetId: frame.stableAssetId,
        itemId: frame.canonicalId as ItemId,
        ...textureFrame(atlas, frame, density, 1)
      } satisfies CurrentSmallIconVisual;
      smallIconsByAssetId.set(visual.assetId, visual);
      smallIconsByItemId.set(visual.itemId, visual);
    }
  }
  const nodeIconsByResourceNodeId = new Map<ResourceNodeId, CurrentResourceNodeIconVisual>();
  for (const frame of nodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    nodeIconsByResourceNodeId.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(nodeIconBody, frame, density, 1)
    });
  }
  for (const frame of frontierNodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    nodeIconsByResourceNodeId.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(frontierNodeIconBody, frame, density, 1)
    });
  }
  for (const frame of steamNodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    nodeIconsByResourceNodeId.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(steamNodeIconBody, frame, density, 1)
    });
  }
  nodeIconsByResourceNodeId.set(
    steamCoalIconFrame.canonicalId as ResourceNodeId,
    {
      assetId: steamCoalIconFrame.stableAssetId,
      resourceNodeId: steamCoalIconFrame.canonicalId as ResourceNodeId,
      ...textureFrame(steamCoalIconBody, steamCoalIconFrame, density, 1)
    }
  );
  for (const frame of electricNodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    nodeIconsByResourceNodeId.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(electricNodeIconBody, frame, density, 1)
    });
  }
  nodeIconsByResourceNodeId.set(
    electricCopperIconFrame.canonicalId as ResourceNodeId,
    {
      assetId: electricCopperIconFrame.stableAssetId,
      resourceNodeId: electricCopperIconFrame.canonicalId as ResourceNodeId,
      ...textureFrame(steamCoalIconBody, electricCopperIconFrame, density, 1)
    }
  );
  for (const frame of automationNodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    nodeIconsByResourceNodeId.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(automationNodeIconBody, frame, density, 1)
    });
  }
  nodeIconsByResourceNodeId.set(
    automationGoldIconFrame.canonicalId as ResourceNodeId,
    {
      assetId: automationGoldIconFrame.stableAssetId,
      resourceNodeId: automationGoldIconFrame.canonicalId as ResourceNodeId,
      ...textureFrame(
        steamCoalIconBody,
        automationGoldIconFrame,
        density,
        1
      )
    }
  );
  const worldItemsByItemId = new Map<ItemId, CurrentWorldItemVisual>();
  for (const frame of worldItems.frames) {
    const visual = {
      assetId: frame.stableAssetId,
      itemId: frame.canonicalId as ItemId,
      ...textureFrame(rawItemBody, frame, density, 1)
    } satisfies CurrentWorldItemVisual;
    worldItemsByItemId.set(visual.itemId, visual);
  }
  for (const [frames, atlas] of [
    [frontierRawItems.frames, frontierRawItemBody],
    [frontierProcessedItems.frames, frontierProcessedItemBody],
    [steamWorldItems.frames, steamWorldItemBody],
    [steamProcessedItems.frames, steamProcessedWorldItemBody],
    [electricWorldItems.frames, electricWorldItemBody],
    [automationWorldItems.frames, automationWorldItemBody]
  ] as const) {
    for (const frame of frames) {
      const visual = {
        assetId: frame.stableAssetId,
        itemId: frame.canonicalId as ItemId,
        ...textureFrame(atlas, frame, density, 1)
      } satisfies CurrentWorldItemVisual;
      worldItemsByItemId.set(visual.itemId, visual);
    }
  }
  const buildingsById = new Map<string, CurrentBuildingIdentityVisual>();
  for (const frame of buildingFrameData.worldFrames) {
    if (!CURRENT_WORLD_BUILDING_IDS.has(frame.buildingId)) continue;
    const textureFrameInput = buildingTextureFrameInput(frame, density);
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.stableAssetId,
      footprint: frame.footprint,
      body: textureFrame(buildingBody, textureFrameInput, density, 1),
      contactShadow: textureFrame(buildingShadow, textureFrameInput, density, 1),
      emissive: textureFrame(buildingEmissive, textureFrameInput, density, 1)
    });
  }
  const buildingCompactIconsByBuildingId =
    new Map<string, CurrentBuildingCompactIconVisual>();
  for (const frame of specializedFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(specializedBody, frame.body, density, 1),
      contactShadow: textureFrame(specializedShadow, frame.contactShadow, density, 1),
      emissive: null
    });
    buildingCompactIconsByBuildingId.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.compactIcon.stableAssetId,
      ...textureFrame(specializedIconBody, frame.compactIcon, density, 1)
    });
  }
  for (const frame of splitterFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(splitterBody, frame.body, density, 1),
      contactShadow: textureFrame(splitterShadow, frame.contactShadow, density, 1),
      emissive: null
    });
    buildingCompactIconsByBuildingId.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.compactIcon.stableAssetId,
      ...textureFrame(splitterIconBody, frame.compactIcon, density, 1)
    });
  }
  for (const frame of frontierBuildingFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(frontierBuildingBody, frame.body, density, 1),
      contactShadow: textureFrame(
        frontierBuildingShadow, frame.contactShadow, density, 1
      ),
      emissive: textureFrame(frontierBuildingEmissive, frame.emissive, density, 1)
    });
    buildingCompactIconsByBuildingId.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.compactIcon.stableAssetId,
      ...textureFrame(frontierBuildingIconBody, frame.compactIcon, density, 1)
    });
  }
  for (const frame of steamBuildingFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(steamBuildingBody, frame.body, density, 1),
      contactShadow: textureFrame(
        steamBuildingShadow, frame.contactShadow, density, 1
      ),
      emissive: textureFrame(
        steamBuildingEmissive, frame.emissive, density, 1
      )
    });
    buildingCompactIconsByBuildingId.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.compactIcon.stableAssetId,
      ...textureFrame(steamBuildingIconBody, frame.compactIcon, density, 1)
    });
  }
  for (const frame of electricBuildingFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(electricBuildingBody, frame.body, density, 1),
      contactShadow: textureFrame(
        electricBuildingShadow, frame.contactShadow, density, 1
      ),
      emissive: textureFrame(
        electricBuildingEmissive, frame.emissive, density, 1
      )
    });
    buildingCompactIconsByBuildingId.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.compactIcon.stableAssetId,
      ...textureFrame(electricBuildingIconBody, frame.compactIcon, density, 1)
    });
  }
  for (const frame of automationBuildingFrames) {
    buildingsById.set(frame.buildingId, {
      buildingId: frame.buildingId,
      assetId: frame.assetSetId,
      footprint: frame.footprint,
      body: textureFrame(automationBuildingBody, frame.body, density, 1),
      contactShadow: textureFrame(
        automationBuildingShadow,
        frame.contactShadow,
        density,
        1
      ),
      emissive: null
    });
  }
  const lightingBuildings = await loadLightingBuildingWorldFrames(
    lightingFrameDataBytes, lightingManifest, registryUrl, fetchImpl, density
  );
  for (const visual of lightingBuildings) buildingsById.set(visual.buildingId, visual);
  const planetaryVisuals = await loadPlanetaryPublishedVisuals(
    registry,
    registryUrl,
    fetchImpl,
    density
  );
  for (const [resourceNodeId, visual] of planetaryVisuals.resourceNodes) {
    resourceNodes.set(resourceNodeId, visual);
  }
  for (const [resourceNodeId, visual] of planetaryVisuals.nodeIcons) {
    nodeIconsByResourceNodeId.set(resourceNodeId, visual);
  }
  for (const [itemId, visual] of planetaryVisuals.smallIcons) {
    smallIconsByAssetId.set(visual.assetId, visual);
    smallIconsByItemId.set(itemId, visual);
  }
  for (const [itemId, visual] of planetaryVisuals.worldItems) {
    worldItemsByItemId.set(itemId, visual);
  }
  for (const [buildingId, visual] of planetaryVisuals.buildings) {
    buildingsById.set(buildingId, visual);
  }
  for (const [buildingId, visual] of planetaryVisuals.buildingIcons) {
    buildingCompactIconsByBuildingId.set(buildingId, visual);
  }
  const starseedVisuals = await loadStarseedPublishedVisuals(
    registry,
    registryUrl,
    fetchImpl,
    density
  );
  for (const [resourceNodeId, visual] of starseedVisuals.resourceNodes) {
    resourceNodes.set(resourceNodeId, visual);
  }
  for (const [resourceNodeId, visual] of starseedVisuals.nodeIcons) {
    nodeIconsByResourceNodeId.set(resourceNodeId, visual);
  }
  for (const [itemId, visual] of starseedVisuals.smallIcons) {
    smallIconsByAssetId.set(visual.assetId, visual);
    smallIconsByItemId.set(itemId, visual);
  }
  for (const [itemId, visual] of starseedVisuals.worldItems) {
    worldItemsByItemId.set(itemId, visual);
  }
  for (const [buildingId, visual] of starseedVisuals.buildings) {
    buildingsById.set(buildingId, visual);
  }
  for (const [buildingId, visual] of starseedVisuals.buildingIcons) {
    buildingCompactIconsByBuildingId.set(buildingId, visual);
  }
  if (resourceNodes.size !== CURRENT_RESOURCE_NODE_ASSET_IDS.length ||
      nodeIconsByResourceNodeId.size !== CURRENT_RESOURCE_NODE_ICON_ASSET_IDS.length ||
      smallIconsByAssetId.size !== CURRENT_SMALL_ICON_ASSET_IDS.length ||
      worldItemsByItemId.size !== CURRENT_WORLD_ITEM_ASSET_IDS.length ||
      buildingsById.size !== CURRENT_WORLD_BUILDING_IDS.size ||
      buildingCompactIconsByBuildingId.size !==
        CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS.length +
        CURRENT_SPLITTER_BUILDING_IDS.length + CURRENT_FRONTIER_BUILDING_IDS.length +
        CURRENT_STEAM_BUILDING_IDS.length + CURRENT_ELECTRIC_BUILDING_IDS.length +
        CURRENT_PLANETARY_BUILDING_IDS.length +
        CURRENT_STARSEED_BUILDING_IDS.length) {
    throw new Error("current player visuals are incomplete");
  }
  const headquartersByEraId = bindPublishedHeadquartersVisuals(
    registry,
    buildingManifest,
    buildingFrameData.worldFrames,
    buildingsById
  );
  return {
    density,
    registryId: "v5-current-player-visuals-v1",
    resourceNodes,
    nodeIconsByResourceNodeId,
    smallIconsByAssetId,
    smallIconsByItemId,
    worldItemsByItemId,
    buildingsById,
    headquartersByEraId,
    buildingCompactIconsByBuildingId
  };
}

export function bindPublishedHeadquartersVisuals(
  registry: Awaited<ReturnType<typeof loadCurrentPlayerVisualRegistry>>,
  buildingManifest: ReturnType<typeof parseBuildingManifest>,
  buildingFrames: readonly BuildingWorldFrameData[],
  buildingsById: ReadonlyMap<string, CurrentBuildingIdentityVisual>
): ReadonlyMap<RuntimeEraId, CurrentBuildingIdentityVisual> {
  const result = new Map<RuntimeEraId, CurrentBuildingIdentityVisual>();
  for (const contract of CURRENT_ERA_PRESENTATION_REGISTRY_V1.entries) {
    if (contract.availability === "unavailable") continue;
    const headquarters = contract.headquarters;
    if (
      headquarters.currentPlayerRegistry.manifest.sha256 !==
        V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256 ||
      headquarters.manifest.path !== registry.buildingManifestPath ||
      headquarters.manifest.sha256 !== BUILDING_MANIFEST_SHA256 ||
      headquarters.frameData.path !== buildingManifest.frameData.path ||
      headquarters.frameData.sha256 !== buildingManifest.frameData.sha256
    ) {
      throw new Error(
        `headquarters presentation publication drift for ${contract.eraId}`
      );
    }
    const frame = buildingFrames.find(
      ({ buildingId }) => buildingId === contract.headquartersBuildingDefinitionId
    );
    const visual = buildingsById.get(contract.headquartersBuildingDefinitionId);
    if (
      !frame ||
      !visual ||
      frame.stableAssetId !== headquarters.contentAssetSetId ||
      !samePresentationPair(frame.footprint, headquarters.footprint) ||
      !samePresentationPair(frame.logicalSize, headquarters.logicalSize) ||
      !samePresentationPair(frame.anchor, headquarters.anchor) ||
      visual.assetId !== headquarters.contentAssetSetId
    ) {
      throw new Error(
        `headquarters presentation frame drift for ${contract.eraId}`
      );
    }
    result.set(contract.eraId, visual);
  }
  return result;
}

function samePresentationPair(
  left: readonly [number, number],
  right: readonly [number, number]
): boolean {
  return left[0] === right[0] && left[1] === right[1];
}

async function loadPlanetaryPublishedVisuals(
  registry: Awaited<ReturnType<typeof loadCurrentPlayerVisualRegistry>>,
  registryUrl: string,
  fetchImpl: typeof fetch,
  density: CurrentVisualDensity
): Promise<PlanetaryVisualBundle> {
  const [resourceManifestBytes, itemManifestBytes, buildingManifestBytes] =
    await Promise.all([
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.planetaryResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryResources,
      fetchImpl,
      "Planetary resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.planetaryItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryItems,
      fetchImpl,
      "Planetary item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(
        registry.planetaryBuildingManifestPath,
        registryUrl
      ),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryBuildings,
      fetchImpl,
      "Planetary building manifest"
    )
  ]);
  const resourceManifest = parsePlanetaryResourceManifest(resourceManifestBytes);
  const itemManifest = parsePlanetaryItemManifest(itemManifestBytes);
  const buildingManifest = parsePlanetaryBuildingManifest(buildingManifestBytes);
  const [resourceFrameData, itemFrameData, buildingFrameData] = await Promise.all([
    Promise.all(frontierFrameDataRequests(
      resourceManifest,
      registryUrl,
      fetchImpl,
      "Planetary resource"
    )),
    Promise.all(frontierFrameDataRequests(
      itemManifest,
      registryUrl,
      fetchImpl,
      "Planetary item"
    )),
    Promise.all(frontierFrameDataRequests(
      buildingManifest,
      registryUrl,
      fetchImpl,
      "Planetary building"
    ))
  ]);
  if (resourceFrameData.length !== 3 || itemFrameData.length !== 2 ||
      buildingFrameData.length !== 3) {
    throw new Error("Planetary frame-data publication is incomplete");
  }
  const [nodeBytes, shadowBytes, nodeIconBytes] = resourceFrameData;
  const [worldItemBytes, itemIconBytes] = itemFrameData;
  const [buildingBodyBytes, buildingShadowBytes, buildingCatalogBytes] =
    buildingFrameData;
  if (!nodeBytes || !shadowBytes || !nodeIconBytes ||
      !worldItemBytes || !itemIconBytes || !buildingBodyBytes ||
      !buildingShadowBytes || !buildingCatalogBytes) {
    throw new Error("Planetary frame-data publication is incomplete");
  }
  const nodes = parseAutomationNativeRoleFrameData(
    nodeBytes,
    PLANETARY_RESOURCE_MANIFEST_ID,
    "body",
    resourceManifest.nodeAssetIds,
    "resourceNodeId",
    density
  );
  const shadows = parseAutomationNativeRoleFrameData(
    shadowBytes,
    PLANETARY_RESOURCE_MANIFEST_ID,
    "contact-shadow",
    resourceManifest.shadowAssetIds,
    "resourceNodeId",
    density
  );
  const nodeIcons = parseAutomationNativeRoleFrameData(
    nodeIconBytes,
    PLANETARY_RESOURCE_MANIFEST_ID,
    "compact-icons",
    resourceManifest.nodeIconAssetIds,
    "resourceNodeId",
    density
  );
  const worldItems = parseAutomationNativeRoleFrameData(
    worldItemBytes,
    PLANETARY_ITEM_MANIFEST_ID,
    "world-items",
    itemManifest.worldAssetIds,
    "itemId",
    density
  );
  const itemIcons = parseAutomationNativeRoleFrameData(
    itemIconBytes,
    PLANETARY_ITEM_MANIFEST_ID,
    "compact-icons",
    itemManifest.iconAssetIds,
    "itemId",
    density
  );
  const buildingBody = parseBuildingRole(
    buildingBodyBytes,
    PLANETARY_BUILDING_MANIFEST_ID,
    "Planetary",
    "world-body",
    buildingManifest.records.map(({ bodyAssetId }) => bodyAssetId),
    density
  );
  const buildingShadows = parseBuildingRole(
    buildingShadowBytes,
    PLANETARY_BUILDING_MANIFEST_ID,
    "Planetary",
    "world-contact-shadow",
    buildingManifest.records.map(({ shadowAssetId }) => shadowAssetId),
    density
  );
  const buildingCatalog = parseBuildingRole(
    buildingCatalogBytes,
    PLANETARY_BUILDING_MANIFEST_ID,
    "Planetary",
    "catalog-thumbnails",
    buildingManifest.records.map(({ catalogAssetId }) => catalogAssetId),
    density
  );
  const [nodeAtlas, shadowAtlas, nodeIconAtlas, worldItemAtlas, itemIconAtlas,
    buildingBodyAtlas, buildingShadowAtlas, buildingCatalogAtlas] =
    await Promise.all([
      loadAtlas(nodes.atlas, registryUrl, fetchImpl, "Planetary resource body"),
      loadAtlas(shadows.atlas, registryUrl, fetchImpl, "Planetary resource shadow"),
      loadAtlas(nodeIcons.atlas, registryUrl, fetchImpl, "Planetary resource icon"),
      loadAtlas(worldItems.atlas, registryUrl, fetchImpl, "Planetary world item"),
      loadAtlas(itemIcons.atlas, registryUrl, fetchImpl, "Planetary item icon"),
      loadAtlas(buildingBody.atlas, registryUrl, fetchImpl, "Planetary building body"),
      loadAtlas(
        buildingShadows.atlas,
        registryUrl,
        fetchImpl,
        "Planetary building contact shadow"
      ),
      loadAtlas(
        buildingCatalog.atlas,
        registryUrl,
        fetchImpl,
        "Planetary building catalog identity"
      )
    ]);
  const resourceNodeVisuals = new Map<ResourceNodeId, CurrentResourceNodeVisual>();
  for (const [index, frame] of nodes.frames.entries()) {
    const shadow = shadows.frames[index];
    if (!shadow || shadow.canonicalId !== frame.canonicalId) {
      throw new Error(`Planetary resource shadow mapping is invalid: ${frame.canonicalId}`);
    }
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    resourceNodeVisuals.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      body: textureFrame(nodeAtlas, frame, density, 1),
      contactShadow: textureFrame(shadowAtlas, shadow, density, 1)
    });
  }
  const resourceNodeIcons = new Map<ResourceNodeId, CurrentResourceNodeIconVisual>();
  for (const frame of nodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    resourceNodeIcons.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(nodeIconAtlas, frame, density, 1)
    });
  }
  const smallIcons = new Map<ItemId, CurrentSmallIconVisual>();
  for (const frame of itemIcons.frames) {
    const itemId = frame.canonicalId as ItemId;
    smallIcons.set(itemId, {
      assetId: frame.stableAssetId,
      itemId,
      ...textureFrame(itemIconAtlas, frame, density, 1)
    });
  }
  const worldItemVisuals = new Map<ItemId, CurrentWorldItemVisual>();
  for (const frame of worldItems.frames) {
    const itemId = frame.canonicalId as ItemId;
    worldItemVisuals.set(itemId, {
      assetId: frame.stableAssetId,
      itemId,
      ...textureFrame(worldItemAtlas, frame, density, 1)
    });
  }
  const buildings = new Map<string, CurrentBuildingIdentityVisual>();
  const buildingIcons = new Map<string, CurrentBuildingCompactIconVisual>();
  for (const [index, record] of buildingManifest.records.entries()) {
    const body = buildingBody.frames[index];
    const shadow = buildingShadows.frames[index];
    const catalog = buildingCatalog.frames[index];
    if (!body || !shadow || !catalog ||
        [body, shadow, catalog].some(
          ({ canonicalId }) => canonicalId !== record.buildingId
        )) {
      throw new Error(
        `Planetary building role mapping is invalid: ${record.buildingId}`
      );
    }
    buildings.set(record.buildingId, {
      buildingId: record.buildingId,
      assetId: record.assetSetId,
      footprint: record.footprint,
      body: textureFrame(buildingBodyAtlas, body, density, 1),
      contactShadow: textureFrame(buildingShadowAtlas, shadow, density, 1),
      emissive: null
    });
    buildingIcons.set(record.buildingId, {
      buildingId: record.buildingId,
      assetId: catalog.stableAssetId,
      ...textureFrame(buildingCatalogAtlas, catalog, density, 1)
    });
  }
  if (resourceNodeVisuals.size !== CURRENT_PLANETARY_RESOURCE_NODE_IDS.length ||
      resourceNodeIcons.size !== CURRENT_PLANETARY_RESOURCE_NODE_IDS.length ||
      smallIcons.size !== CURRENT_PLANETARY_ITEM_IDS.length ||
      worldItemVisuals.size !== CURRENT_PLANETARY_ITEM_IDS.length ||
      buildings.size !== CURRENT_PLANETARY_BUILDING_IDS.length ||
      buildingIcons.size !== CURRENT_PLANETARY_BUILDING_IDS.length) {
    throw new Error("Planetary player visuals are incomplete");
  }
  return {
    resourceNodes: resourceNodeVisuals,
    nodeIcons: resourceNodeIcons,
    smallIcons,
    worldItems: worldItemVisuals,
    buildings,
    buildingIcons
  };
}

async function loadStarseedPublishedVisuals(
  registry: Awaited<ReturnType<typeof loadCurrentPlayerVisualRegistry>>,
  registryUrl: string,
  fetchImpl: typeof fetch,
  density: CurrentVisualDensity
): Promise<StarseedVisualBundle> {
  const [resourceManifestBytes, itemManifestBytes, buildingManifestBytes] =
    await Promise.all([
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.starseedResourceManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedResources,
      fetchImpl,
      "Starseed resource manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(registry.starseedItemManifestPath, registryUrl),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedItems,
      fetchImpl,
      "Starseed item manifest"
    ),
    fetchVerified(
      resolveV5RuntimeAssetUrl(
        registry.starseedBuildingManifestPath,
        registryUrl
      ),
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedBuildings,
      fetchImpl,
      "Starseed building manifest"
    )
  ]);
  const resourceManifest = parseStarseedResourceManifest(resourceManifestBytes);
  const itemManifest = parseStarseedItemManifest(itemManifestBytes);
  const buildingManifest = parseStarseedBuildingManifest(buildingManifestBytes);
  const [resourceFrameData, itemFrameData, buildingFrameData] = await Promise.all([
    Promise.all(frontierFrameDataRequests(
      resourceManifest,
      registryUrl,
      fetchImpl,
      "Starseed resource"
    )),
    Promise.all(frontierFrameDataRequests(
      itemManifest,
      registryUrl,
      fetchImpl,
      "Starseed item"
    )),
    Promise.all(frontierFrameDataRequests(
      buildingManifest,
      registryUrl,
      fetchImpl,
      "Starseed building"
    ))
  ]);
  if (resourceFrameData.length !== 3 || itemFrameData.length !== 2 ||
      buildingFrameData.length !== 3) {
    throw new Error("Starseed frame-data publication is incomplete");
  }
  const [nodeBytes, shadowBytes, nodeIconBytes] = resourceFrameData;
  const [worldItemBytes, itemIconBytes] = itemFrameData;
  const [buildingBodyBytes, buildingShadowBytes, buildingCatalogBytes] =
    buildingFrameData;
  if (!nodeBytes || !shadowBytes || !nodeIconBytes ||
      !worldItemBytes || !itemIconBytes || !buildingBodyBytes ||
      !buildingShadowBytes || !buildingCatalogBytes) {
    throw new Error("Starseed frame-data publication is incomplete");
  }
  const nodes = parseAutomationNativeRoleFrameData(
    nodeBytes,
    STARSEED_RESOURCE_MANIFEST_ID,
    "body",
    resourceManifest.nodeAssetIds,
    "resourceNodeId",
    density
  );
  const shadows = parseAutomationNativeRoleFrameData(
    shadowBytes,
    STARSEED_RESOURCE_MANIFEST_ID,
    "contact-shadow",
    resourceManifest.shadowAssetIds,
    "resourceNodeId",
    density
  );
  const nodeIcons = parseAutomationNativeRoleFrameData(
    nodeIconBytes,
    STARSEED_RESOURCE_MANIFEST_ID,
    "compact-icons",
    resourceManifest.nodeIconAssetIds,
    "resourceNodeId",
    density
  );
  const worldItems = parseAutomationNativeRoleFrameData(
    worldItemBytes,
    STARSEED_ITEM_MANIFEST_ID,
    "world-items",
    itemManifest.worldAssetIds,
    "itemId",
    density
  );
  const itemIcons = parseAutomationNativeRoleFrameData(
    itemIconBytes,
    STARSEED_ITEM_MANIFEST_ID,
    "compact-icons",
    itemManifest.iconAssetIds,
    "itemId",
    density
  );
  const buildingBody = parseBuildingRole(
    buildingBodyBytes,
    STARSEED_BUILDING_MANIFEST_ID,
    "Starseed",
    "world-body",
    buildingManifest.records.map(({ bodyAssetId }) => bodyAssetId),
    density
  );
  const buildingShadows = parseBuildingRole(
    buildingShadowBytes,
    STARSEED_BUILDING_MANIFEST_ID,
    "Starseed",
    "world-contact-shadow",
    buildingManifest.records.map(({ shadowAssetId }) => shadowAssetId),
    density
  );
  const buildingCatalog = parseBuildingRole(
    buildingCatalogBytes,
    STARSEED_BUILDING_MANIFEST_ID,
    "Starseed",
    "catalog-thumbnails",
    buildingManifest.records.map(({ catalogAssetId }) => catalogAssetId),
    density
  );
  const [nodeAtlas, shadowAtlas, nodeIconAtlas, worldItemAtlas, itemIconAtlas,
    buildingBodyAtlas, buildingShadowAtlas, buildingCatalogAtlas] =
    await Promise.all([
      loadAtlas(nodes.atlas, registryUrl, fetchImpl, "Starseed resource body"),
      loadAtlas(
        shadows.atlas,
        registryUrl,
        fetchImpl,
        "Starseed resource contact shadow"
      ),
      loadAtlas(
        nodeIcons.atlas,
        registryUrl,
        fetchImpl,
        "Starseed resource compact icon"
      ),
      loadAtlas(worldItems.atlas, registryUrl, fetchImpl, "Starseed world item"),
      loadAtlas(itemIcons.atlas, registryUrl, fetchImpl, "Starseed item icon"),
      loadAtlas(
        buildingBody.atlas,
        registryUrl,
        fetchImpl,
        "Starseed building body"
      ),
      loadAtlas(
        buildingShadows.atlas,
        registryUrl,
        fetchImpl,
        "Starseed building contact shadow"
      ),
      loadAtlas(
        buildingCatalog.atlas,
        registryUrl,
        fetchImpl,
        "Starseed building catalog identity"
      )
    ]);
  const resourceNodeVisuals = new Map<ResourceNodeId, CurrentResourceNodeVisual>();
  for (const [index, frame] of nodes.frames.entries()) {
    const shadow = shadows.frames[index];
    if (!shadow || shadow.canonicalId !== frame.canonicalId) {
      throw new Error(`Starseed resource shadow mapping is invalid: ${frame.canonicalId}`);
    }
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    resourceNodeVisuals.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      body: textureFrame(nodeAtlas, frame, density, 1),
      contactShadow: textureFrame(shadowAtlas, shadow, density, 1)
    });
  }
  const resourceNodeIcons = new Map<ResourceNodeId, CurrentResourceNodeIconVisual>();
  for (const frame of nodeIcons.frames) {
    const resourceNodeId = frame.canonicalId as ResourceNodeId;
    resourceNodeIcons.set(resourceNodeId, {
      assetId: frame.stableAssetId,
      resourceNodeId,
      ...textureFrame(nodeIconAtlas, frame, density, 1)
    });
  }
  const smallIcons = new Map<ItemId, CurrentSmallIconVisual>();
  for (const frame of itemIcons.frames) {
    const itemId = frame.canonicalId as ItemId;
    smallIcons.set(itemId, {
      assetId: frame.stableAssetId,
      itemId,
      ...textureFrame(itemIconAtlas, frame, density, 1)
    });
  }
  const worldItemVisuals = new Map<ItemId, CurrentWorldItemVisual>();
  for (const frame of worldItems.frames) {
    const itemId = frame.canonicalId as ItemId;
    worldItemVisuals.set(itemId, {
      assetId: frame.stableAssetId,
      itemId,
      ...textureFrame(worldItemAtlas, frame, density, 1)
    });
  }
  const buildings = new Map<string, CurrentBuildingIdentityVisual>();
  const buildingIcons = new Map<string, CurrentBuildingCompactIconVisual>();
  for (const [index, record] of buildingManifest.records.entries()) {
    const body = buildingBody.frames[index];
    const shadow = buildingShadows.frames[index];
    const catalog = buildingCatalog.frames[index];
    if (!body || !shadow || !catalog ||
        [body, shadow, catalog].some(
          ({ canonicalId }) => canonicalId !== record.buildingId
        )) {
      throw new Error(
        `Starseed building role mapping is invalid: ${record.buildingId}`
      );
    }
    buildings.set(record.buildingId, {
      buildingId: record.buildingId,
      assetId: record.assetSetId,
      footprint: record.footprint,
      body: textureFrame(buildingBodyAtlas, body, density, 1),
      contactShadow: textureFrame(buildingShadowAtlas, shadow, density, 1),
      emissive: null
    });
    buildingIcons.set(record.buildingId, {
      buildingId: record.buildingId,
      assetId: catalog.stableAssetId,
      ...textureFrame(buildingCatalogAtlas, catalog, density, 1)
    });
  }
  if (resourceNodeVisuals.size !== CURRENT_STARSEED_RESOURCE_NODE_IDS.length ||
      resourceNodeIcons.size !== CURRENT_STARSEED_RESOURCE_NODE_IDS.length ||
      smallIcons.size !== CURRENT_STARSEED_ITEM_IDS.length ||
      worldItemVisuals.size !== CURRENT_STARSEED_ITEM_IDS.length ||
      buildings.size !== CURRENT_STARSEED_BUILDING_IDS.length ||
      buildingIcons.size !== CURRENT_STARSEED_BUILDING_IDS.length) {
    throw new Error("Starseed player visuals are incomplete");
  }
  return {
    resourceNodes: resourceNodeVisuals,
    nodeIcons: resourceNodeIcons,
    smallIcons,
    worldItems: worldItemVisuals,
    buildings,
    buildingIcons
  };
}

function parsePlanetaryBuildingManifest(
  bytes: Uint8Array
): AutomationBuildingManifest {
  const value = parseJson(bytes, "Planetary building manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== PLANETARY_BUILDING_MANIFEST_ID ||
      value.status !==
        "production-ready-planetary-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_PLANETARY_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_PLANETARY_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_PLANETARY_BUILDING_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Planetary building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const buildingId = CURRENT_PLANETARY_BUILDING_IDS[index];
    if (!buildingId || !isRecord(record) ||
        record.buildingId !== buildingId ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" ||
        typeof record.contactShadowAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" ||
        record.compactIconAssetId !== record.catalogAssetId ||
        record.compactIconPolicy !==
          "catalog-identity-frame-reused-without-duplicate-stable-ID" ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Planetary building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.contactShadowAssetId,
      catalogAssetId: record.catalogAssetId
    } satisfies AutomationBuildingRecord;
  });
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["catalog-thumbnails"])
    ]
  };
}

function parsePlanetaryResourceManifest(bytes: Uint8Array): SteamResourceManifest {
  const value = parseJson(bytes, "Planetary resource manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== PLANETARY_RESOURCE_MANIFEST_ID ||
      value.status !== "production-ready-planetary-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.singleAuthority !== true ||
      value.currentCoverageCount !== CURRENT_PLANETARY_RESOURCE_NODE_IDS.length ||
      value.holdPublishedCount !== 0 || !Array.isArray(value.records) ||
      value.records.length !== CURRENT_PLANETARY_RESOURCE_NODE_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Planetary resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const resourceNodeId = CURRENT_PLANETARY_RESOURCE_NODE_IDS[index];
    const bodyAssetId = PLANETARY_RESOURCE_NODE_ASSET_IDS[index];
    if (!resourceNodeId || !bodyAssetId || !isRecord(record) ||
        record.resourceNodeId !== resourceNodeId ||
        record.bodyAssetId !== bodyAssetId ||
        record.contactShadowAssetId !== `${bodyAssetId.slice(0, -5)}.contact-shadow` ||
        record.compactIconAssetId !== `${bodyAssetId.slice(0, -5)}.compact-icon` ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Planetary resource record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData.body),
      parseFileReference(value.frameData["contact-shadow"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    nodeAssetIds: records.map(({ bodyAssetId }) => bodyAssetId),
    shadowAssetIds: records.map(({ contactShadowAssetId }) => contactShadowAssetId),
    nodeIconAssetIds: records.map(({ compactIconAssetId }) => compactIconAssetId)
  };
}

function parsePlanetaryItemManifest(bytes: Uint8Array): SteamItemManifest {
  const value = parseJson(bytes, "Planetary item manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== PLANETARY_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-planetary-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_PLANETARY_ITEM_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_PLANETARY_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_PLANETARY_ITEM_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Planetary item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_PLANETARY_ITEM_IDS[index];
    const worldAssetId = PLANETARY_WORLD_ITEM_ASSET_IDS[index];
    const iconAssetId = PLANETARY_SMALL_ICON_ASSET_IDS[index];
    if (!itemId || !worldAssetId || !iconAssetId || !isRecord(record) ||
        record.itemId !== itemId || record.worldAssetId !== worldAssetId ||
        record.iconAssetId !== iconAssetId ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Planetary item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["world-items"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseStarseedBuildingManifest(
  bytes: Uint8Array
): AutomationBuildingManifest {
  const value = parseJson(bytes, "Starseed building manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== STARSEED_BUILDING_MANIFEST_ID ||
      value.status !==
        "production-ready-starseed-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_STARSEED_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_STARSEED_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STARSEED_BUILDING_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Starseed building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const buildingId = CURRENT_STARSEED_BUILDING_IDS[index];
    if (!buildingId || !isRecord(record) ||
        record.buildingId !== buildingId ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" ||
        typeof record.contactShadowAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" ||
        record.compactIconAssetId !== record.catalogAssetId ||
        record.compactIconPolicy !==
          "catalog-identity-frame-reused-without-duplicate-stable-ID" ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Starseed building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.contactShadowAssetId,
      catalogAssetId: record.catalogAssetId
    } satisfies AutomationBuildingRecord;
  });
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["catalog-thumbnails"])
    ]
  };
}

function parseStarseedResourceManifest(bytes: Uint8Array): SteamResourceManifest {
  const value = parseJson(bytes, "Starseed resource manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== STARSEED_RESOURCE_MANIFEST_ID ||
      value.status !== "production-ready-starseed-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.singleAuthority !== true ||
      value.currentCoverageCount !== CURRENT_STARSEED_RESOURCE_NODE_IDS.length ||
      value.holdPublishedCount !== 0 || !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STARSEED_RESOURCE_NODE_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Starseed resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const resourceNodeId = CURRENT_STARSEED_RESOURCE_NODE_IDS[index];
    const bodyAssetId = STARSEED_RESOURCE_NODE_ASSET_IDS[index];
    if (!resourceNodeId || !bodyAssetId || !isRecord(record) ||
        record.resourceNodeId !== resourceNodeId ||
        record.bodyAssetId !== bodyAssetId ||
        record.contactShadowAssetId !== `${bodyAssetId.slice(0, -5)}.contact-shadow` ||
        record.compactIconAssetId !== `${bodyAssetId.slice(0, -5)}.compact-icon` ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Starseed resource record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData.body),
      parseFileReference(value.frameData["contact-shadow"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    nodeAssetIds: records.map(({ bodyAssetId }) => bodyAssetId),
    shadowAssetIds: records.map(({ contactShadowAssetId }) => contactShadowAssetId),
    nodeIconAssetIds: records.map(({ compactIconAssetId }) => compactIconAssetId)
  };
}

function parseStarseedItemManifest(bytes: Uint8Array): SteamItemManifest {
  const value = parseJson(bytes, "Starseed item manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== STARSEED_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-starseed-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_STARSEED_ITEM_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_STARSEED_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STARSEED_ITEM_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Starseed item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_STARSEED_ITEM_IDS[index];
    const worldAssetId = STARSEED_WORLD_ITEM_ASSET_IDS[index];
    const iconAssetId = STARSEED_SMALL_ICON_ASSET_IDS[index];
    if (!itemId || !worldAssetId || !iconAssetId || !isRecord(record) ||
        record.itemId !== itemId || record.worldAssetId !== worldAssetId ||
        record.iconAssetId !== iconAssetId ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Starseed item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["world-items"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseWorldResourceManifest(bytes: Uint8Array, density: CurrentVisualDensity) {
  const value = parseJson(bytes, "world resource manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== WORLD_RESOURCE_MANIFEST_ID ||
      value.familyId !== WORLD_RESOURCE_MANIFEST_ID ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true ||
      value.resourceNodeCount !== 6 ||
      value.failClosed !== true ||
      !Array.isArray(value.records) || value.records.length !== 6 ||
      !isRecord(value.frameData)) {
    throw new Error("world resource manifest contract is invalid");
  }
  const frameData = value.frameData;
  return {
    nodeFrameData: parseFileReference(frameData["world-nodes"]),
    shadowFrameData: parseFileReference(frameData["world-contact-shadows"]),
    iconFrameData: parseFileReference(frameData["compact-icons"]),
    nodeIconFrameData: parseFileReference(frameData["node-compact-icons"]),
    rawItemFrameData: parseFileReference(frameData["raw-items"])
  };
}

interface FrontierFramePublication {
  readonly frameDataReferences: readonly {
    readonly path: string;
    readonly sha256: string;
  }[];
}

interface FrontierResourceManifest extends FrontierFramePublication {
  readonly nodeAssetIds: readonly string[];
  readonly shadowAssetIds: readonly string[];
  readonly itemWorldAssetIds: readonly string[];
  readonly itemIconAssetIds: readonly string[];
  readonly nodeIconAssetIds: readonly string[];
}

interface FrontierItemManifest extends FrontierFramePublication {
  readonly worldAssetIds: readonly string[];
  readonly iconAssetIds: readonly string[];
}

interface SteamResourceManifest extends FrontierFramePublication {
  readonly nodeAssetIds: readonly string[];
  readonly shadowAssetIds: readonly string[];
  readonly nodeIconAssetIds: readonly string[];
}

interface SteamItemManifest extends FrontierFramePublication {
  readonly worldAssetIds: readonly string[];
  readonly iconAssetIds: readonly string[];
}

type SteamProcessedItemManifest = SteamItemManifest;
type ElectricResourceManifest = SteamResourceManifest;
type ElectricItemManifest = SteamItemManifest;
type AutomationResourceManifest = SteamResourceManifest;
type AutomationItemManifest = SteamItemManifest;

interface SteamCoalResourceManifest {
  readonly frameData: { readonly path: string; readonly sha256: string };
  readonly compactIconFrameData: {
    readonly path: string;
    readonly sha256: string;
  };
  readonly body: AtlasReference;
  readonly shadow: AtlasReference;
  readonly compactIcon: AtlasReference;
}

interface FrontierBuildingRecord {
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly footprint: readonly [number, number];
  readonly productStatus: "CURRENT-EXECUTABLE" | "HOLD";
  readonly bodyAssetId: string;
  readonly shadowAssetId: string;
  readonly emissiveAssetId: string;
  readonly catalogAssetId: string;
  readonly iconAssetId: string;
}

interface FrontierBuildingManifest extends FrontierFramePublication {
  readonly records: readonly FrontierBuildingRecord[];
}

type SteamBuildingManifest = FrontierBuildingManifest;
type ElectricBuildingManifest = FrontierBuildingManifest;

interface AutomationBuildingRecord {
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly footprint: readonly [number, number];
  readonly bodyAssetId: string;
  readonly shadowAssetId: string;
  readonly catalogAssetId: string;
}

interface AutomationBuildingManifest extends FrontierFramePublication {
  readonly records: readonly AutomationBuildingRecord[];
}

interface AutomationBuildingRoles {
  readonly body: ReturnType<typeof parseBuildingRole>;
  readonly shadow: ReturnType<typeof parseBuildingRole>;
}

interface AutomationBuildingVisualFrame extends AutomationBuildingRecord {
  readonly body: ResourceFrameData;
  readonly contactShadow: ResourceFrameData;
}

interface PlanetaryVisualBundle {
  readonly resourceNodes: ReadonlyMap<ResourceNodeId, CurrentResourceNodeVisual>;
  readonly nodeIcons: ReadonlyMap<ResourceNodeId, CurrentResourceNodeIconVisual>;
  readonly smallIcons: ReadonlyMap<ItemId, CurrentSmallIconVisual>;
  readonly worldItems: ReadonlyMap<ItemId, CurrentWorldItemVisual>;
  readonly buildings: ReadonlyMap<string, CurrentBuildingIdentityVisual>;
  readonly buildingIcons: ReadonlyMap<string, CurrentBuildingCompactIconVisual>;
}

interface StarseedVisualBundle {
  readonly resourceNodes: ReadonlyMap<ResourceNodeId, CurrentResourceNodeVisual>;
  readonly nodeIcons: ReadonlyMap<ResourceNodeId, CurrentResourceNodeIconVisual>;
  readonly smallIcons: ReadonlyMap<ItemId, CurrentSmallIconVisual>;
  readonly worldItems: ReadonlyMap<ItemId, CurrentWorldItemVisual>;
  readonly buildings: ReadonlyMap<string, CurrentBuildingIdentityVisual>;
  readonly buildingIcons: ReadonlyMap<string, CurrentBuildingCompactIconVisual>;
}

interface FrontierBuildingRoles {
  readonly body: ReturnType<typeof parseBuildingRole>;
  readonly shadow: ReturnType<typeof parseBuildingRole>;
  readonly emissive: ReturnType<typeof parseBuildingRole>;
  readonly catalog: ReturnType<typeof parseBuildingRole>;
  readonly icon: ReturnType<typeof parseBuildingRole>;
}

interface FrontierBuildingVisualFrame {
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly footprint: readonly [number, number];
  readonly body: ResourceFrameData;
  readonly contactShadow: ResourceFrameData;
  readonly emissive: ResourceFrameData;
  readonly compactIcon: ResourceFrameData;
}

function parseFrontierResourceManifest(bytes: Uint8Array): FrontierResourceManifest {
  const value = parseJson(bytes, "Frontier resource manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== FRONTIER_RESOURCE_MANIFEST_ID ||
      value.status !== "production-ready-frontier-six-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== 6 || value.currentExecutableCount !== 6 ||
      !Array.isArray(value.records) || value.records.length !== 6 ||
      !isRecord(value.frameData)) {
    throw new Error("Frontier resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    if (!isRecord(record) || typeof record.resourceNodeId !== "string" ||
        typeof record.itemId !== "string" || typeof record.nodeAssetId !== "string" ||
        typeof record.shadowAssetId !== "string" ||
        typeof record.itemWorldAssetId !== "string" ||
        typeof record.itemIconAssetId !== "string" ||
        typeof record.nodeIconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Frontier resource record ${index} is invalid`);
    }
    return record;
  });
  if (!sameStringSet(
    records.map(({ resourceNodeId }) => resourceNodeId),
    CURRENT_FRONTIER_RESOURCE_NODE_IDS
  )) {
    throw new Error("Frontier resource node coverage is invalid");
  }
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["world-nodes"]),
      parseFileReference(value.frameData["world-contact-shadows"]),
      parseFileReference(value.frameData["node-compact-icons"]),
      parseFileReference(value.frameData["compact-icons"]),
      parseFileReference(value.frameData["raw-items"])
    ],
    nodeAssetIds: records.map(({ nodeAssetId }) => nodeAssetId),
    shadowAssetIds: records.map(({ shadowAssetId }) => shadowAssetId),
    itemWorldAssetIds: records.map(({ itemWorldAssetId }) => itemWorldAssetId),
    itemIconAssetIds: records.map(({ itemIconAssetId }) => itemIconAssetId),
    nodeIconAssetIds: records.map(({ nodeIconAssetId }) => nodeIconAssetId)
  };
}

function parseFrontierItemManifest(bytes: Uint8Array): FrontierItemManifest {
  const value = parseJson(bytes, "Frontier item manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== FRONTIER_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-frontier-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== 28 || value.currentExecutableCount !== 28 ||
      !Array.isArray(value.records) || value.records.length !== 28 ||
      !isRecord(value.frameData)) {
    throw new Error("Frontier item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    if (!isRecord(record) || typeof record.itemId !== "string" ||
        typeof record.worldAssetId !== "string" || typeof record.iconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Frontier item record ${index} is invalid`);
    }
    return record;
  });
  if (!sameStringOrder(records.map(({ itemId }) => itemId), FRONTIER_PROCESSED_ITEM_IDS) ||
      !sameStringOrder(records.map(({ worldAssetId }) => worldAssetId),
        FRONTIER_PROCESSED_WORLD_ITEM_ASSET_IDS) ||
      !sameStringOrder(records.map(({ iconAssetId }) => iconAssetId),
        FRONTIER_PROCESSED_SMALL_ICON_ASSET_IDS)) {
    throw new Error("Frontier processed item coverage is invalid");
  }
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["compact-icons"]),
      parseFileReference(value.frameData["world-items"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseFrontierBuildingManifest(bytes: Uint8Array): FrontierBuildingManifest {
  const value = parseJson(bytes, "Frontier building manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== FRONTIER_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-frontier-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== 18 || value.currentExecutableCount !== 17 ||
      !Array.isArray(value.records) || value.records.length !== 18 ||
      !isRecord(value.frameData)) {
    throw new Error("Frontier building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    if (!isRecord(record) || typeof record.buildingId !== "string" ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" || typeof record.shadowAssetId !== "string" ||
        typeof record.emissiveAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" || typeof record.iconAssetId !== "string" ||
        (record.productStatus !== "CURRENT-EXECUTABLE" && record.productStatus !== "HOLD")) {
      throw new Error(`Frontier building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      productStatus: record.productStatus,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.shadowAssetId,
      emissiveAssetId: record.emissiveAssetId,
      catalogAssetId: record.catalogAssetId,
      iconAssetId: record.iconAssetId
    } satisfies FrontierBuildingRecord;
  });
  const current = records.filter(({ productStatus }) => productStatus === "CURRENT-EXECUTABLE");
  const hold = records.filter(({ productStatus }) => productStatus === "HOLD");
  if (!sameStringSet(current.map(({ buildingId }) => buildingId), CURRENT_FRONTIER_BUILDING_IDS) ||
      hold.length !== 1 || hold[0]?.buildingId !== "building.frontier.settlement-depot") {
    throw new Error("Frontier building publication scope is invalid");
  }
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["world-emissive"]),
      parseFileReference(value.frameData["catalog-thumbnails"]),
      parseFileReference(value.frameData["compact-icons"])
    ]
  };
}

function parseSteamResourceManifest(bytes: Uint8Array): SteamResourceManifest {
  const value = parseJson(bytes, "Steam resource manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== STEAM_RESOURCE_MANIFEST_ID ||
      value.status !==
        "production-ready-steam-native-resource-nodes-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== CURRENT_STEAM_RESOURCE_NODE_IDS.length ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STEAM_RESOURCE_NODE_IDS.length ||
      !isRecord(value.consumerFrameData)) {
    throw new Error("Steam resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const resourceNodeId = CURRENT_STEAM_RESOURCE_NODE_IDS[index];
    const nodeAssetId = STEAM_RESOURCE_NODE_ASSET_IDS[index];
    const outputItemId = CURRENT_STEAM_RAW_ITEM_IDS[index];
    if (!resourceNodeId || !nodeAssetId || !outputItemId || !isRecord(record) ||
        record.resourceNodeId !== resourceNodeId ||
        record.outputItemId !== outputItemId || record.assetSetId !== nodeAssetId ||
        record.contactShadowAssetId !== `${nodeAssetId}.contact-shadow` ||
        record.compactIconAssetId !== `${nodeAssetId}.compact-icon` ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Steam resource record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.consumerFrameData.body),
      parseFileReference(value.consumerFrameData["contact-shadow"]),
      parseFileReference(value.consumerFrameData["compact-icons"])
    ],
    nodeAssetIds: records.map(({ assetSetId }) => assetSetId),
    shadowAssetIds: records.map(({ contactShadowAssetId }) => contactShadowAssetId),
    nodeIconAssetIds: records.map(({ compactIconAssetId }) => compactIconAssetId)
  };
}

function parseSteamItemManifest(bytes: Uint8Array): SteamItemManifest {
  const value = parseJson(bytes, "Steam raw-item manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== STEAM_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-steam-raw-items-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== CURRENT_STEAM_RAW_ITEM_IDS.length ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STEAM_RAW_ITEM_IDS.length ||
      !isRecord(value.consumerFrameData)) {
    throw new Error("Steam raw-item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_STEAM_RAW_ITEM_IDS[index];
    const worldAssetId = STEAM_RAW_WORLD_ITEM_ASSET_IDS[index];
    const iconAssetId = STEAM_RAW_SMALL_ICON_ASSET_IDS[index];
    if (!itemId || !worldAssetId || !iconAssetId || !isRecord(record) ||
        record.itemId !== itemId || record.worldAssetId !== worldAssetId ||
        record.iconAssetId !== iconAssetId ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublication !== true) {
      throw new Error(`Steam raw-item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.consumerFrameData["world-items"]),
      parseFileReference(value.consumerFrameData["compact-icons"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseSteamProcessedItemManifest(
  bytes: Uint8Array
): SteamProcessedItemManifest {
  const value = parseJson(bytes, "Steam processed-item manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== STEAM_PROCESSED_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-steam-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== CURRENT_STEAM_PROCESSED_ITEM_IDS.length ||
      value.currentExecutableCount !== CURRENT_STEAM_PROCESSED_ITEM_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_STEAM_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STEAM_PROCESSED_ITEM_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Steam processed-item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_STEAM_PROCESSED_ITEM_IDS[index];
    const worldAssetId = STEAM_PROCESSED_WORLD_ITEM_ASSET_IDS[index];
    const iconAssetId = STEAM_PROCESSED_SMALL_ICON_ASSET_IDS[index];
    if (!itemId || !worldAssetId || !iconAssetId || !isRecord(record) ||
        record.itemId !== itemId || record.worldAssetId !== worldAssetId ||
        record.iconAssetId !== iconAssetId ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Steam processed-item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["compact-icons"]),
      parseFileReference(value.frameData["world-items"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseSteamBuildingManifest(bytes: Uint8Array): SteamBuildingManifest {
  const value = parseJson(bytes, "Steam building manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== STEAM_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-steam-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      value.currentExecutableCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      value.runtimeBindingEligibleCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      !sameStringOrder(value.holdExcludedBuildingIds, HOLD_STEAM_BUILDING_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STEAM_BUILDING_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Steam building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    if (!isRecord(record) || typeof record.buildingId !== "string" ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" ||
        typeof record.shadowAssetId !== "string" ||
        typeof record.emissiveAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" ||
        typeof record.iconAssetId !== "string" ||
        record.status !== "current-executable" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimeBindingEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Steam building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      productStatus: record.productStatus,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.shadowAssetId,
      emissiveAssetId: record.emissiveAssetId,
      catalogAssetId: record.catalogAssetId,
      iconAssetId: record.iconAssetId
    } satisfies FrontierBuildingRecord;
  });
  if (!sameStringSet(
    records.map(({ buildingId }) => buildingId),
    CURRENT_STEAM_BUILDING_IDS
  )) {
    throw new Error("Steam building publication scope is invalid");
  }
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["world-emissive"]),
      parseFileReference(value.frameData["catalog-thumbnails"]),
      parseFileReference(value.frameData["compact-icons"])
    ]
  };
}

function parseElectricResourceManifest(
  bytes: Uint8Array
): ElectricResourceManifest {
  const value = parseJson(bytes, "Electric resource manifest");
  const externalCopper = isRecord(value.externalCopperAuthority)
    ? value.externalCopperAuthority
    : null;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== ELECTRIC_RESOURCE_MANIFEST_ID ||
      value.status !==
        "production-ready-electric-native-resource-nodes-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.recordCount !== CURRENT_ELECTRIC_RESOURCE_NODE_IDS.length ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_ELECTRIC_RESOURCE_NODE_IDS.length ||
      !isRecord(value.frameData) || externalCopper === null ||
      externalCopper.resourceNodeId !== "resource-node.copper-vein" ||
      externalCopper.assetSetId !== ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID ||
      externalCopper.contactShadowAssetId !==
        `${ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID}.contact-shadow` ||
      externalCopper.compactIconAssetId !==
        `${ELECTRIC_COPPER_RESOURCE_NODE_ASSET_ID}.compact-icon` ||
      externalCopper.manifest !==
        "assets/manifests/v5-fireseed-world-resource-nodes-v1.json") {
    throw new Error("Electric resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const resourceNodeId = CURRENT_ELECTRIC_RESOURCE_NODE_IDS[index];
    if (!resourceNodeId || !isRecord(record) ||
        record.resourceNodeId !== resourceNodeId ||
        typeof record.outputItemId !== "string" ||
        typeof record.assetSetId !== "string" ||
        typeof record.contactShadowAssetId !== "string" ||
        typeof record.compactIconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Electric resource record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData.body),
      parseFileReference(value.frameData["contact-shadow"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    nodeAssetIds: records.map(({ assetSetId }) => assetSetId),
    shadowAssetIds: records.map(({ contactShadowAssetId }) => contactShadowAssetId),
    nodeIconAssetIds: records.map(({ compactIconAssetId }) => compactIconAssetId)
  };
}

function parseElectricItemManifest(bytes: Uint8Array): ElectricItemManifest {
  const value = parseJson(bytes, "Electric item manifest");
  const externalCopper = isRecord(value.externalCopperAuthority)
    ? value.externalCopperAuthority
    : null;
  if (value.schemaVersion !== 1 || value.manifestId !== ELECTRIC_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-electric-materials-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noGenericFallback !== true ||
      value.recordCount !== CURRENT_ELECTRIC_ITEM_IDS.length ||
      value.currentExecutableCount !== CURRENT_ELECTRIC_ITEM_IDS.length + 1 ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_ELECTRIC_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_ELECTRIC_ITEM_IDS.length ||
      !isRecord(value.frameData) || externalCopper === null ||
      externalCopper.itemId !== "item.copper-ore" ||
      externalCopper.worldAssetId !== "asset.item.copper-ore.world" ||
      externalCopper.iconAssetId !== "asset.item.copper-ore.icon" ||
      externalCopper.manifest !== "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Electric item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_ELECTRIC_ITEM_IDS[index];
    if (!itemId || !isRecord(record) || record.itemId !== itemId ||
        typeof record.worldAssetId !== "string" ||
        typeof record.iconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Electric item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["world-items"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseElectricBuildingManifest(
  bytes: Uint8Array
): ElectricBuildingManifest {
  const value = parseJson(bytes, "Electric building manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== ELECTRIC_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-electric-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noGenericFallback !== true || value.noInventedRuntimePublication !== true ||
      value.recordCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      value.currentExecutableCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      value.runtimeBindingEligibleCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      !sameStringOrder(value.holdExcludedBuildingIds, HOLD_ELECTRIC_BUILDING_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      !isRecord(value.frameData)) {
    throw new Error("Electric building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const buildingId = CURRENT_ELECTRIC_BUILDING_IDS[index];
    if (!buildingId || !isRecord(record) || record.buildingId !== buildingId ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" ||
        typeof record.shadowAssetId !== "string" ||
        typeof record.emissiveAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" ||
        typeof record.iconAssetId !== "string" ||
        record.status !== "current-executable" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimeBindingEligible !== true ||
        record.runtimePublication !== true || record.ag05Consumable !== true) {
      throw new Error(`Electric building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      productStatus: record.productStatus,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.shadowAssetId,
      emissiveAssetId: record.emissiveAssetId,
      catalogAssetId: record.catalogAssetId,
      iconAssetId: record.iconAssetId
    } satisfies FrontierBuildingRecord;
  });
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["world-emissive"]),
      parseFileReference(value.frameData["catalog-thumbnails"]),
      parseFileReference(value.frameData["compact-icons"])
    ]
  };
}

function parseAutomationResourceManifest(
  bytes: Uint8Array
): AutomationResourceManifest {
  const value = parseJson(bytes, "Automation resource manifest");
  const externalGold = isRecord(value.externalGoldAuthority)
    ? value.externalGoldAuthority
    : null;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== AUTOMATION_RESOURCE_MANIFEST_ID ||
      value.status !== "production-ready-automation-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.currentCoverageCount !== CURRENT_AUTOMATION_RESOURCE_NODE_IDS.length + 1 ||
      value.newAtlasRecordCount !== CURRENT_AUTOMATION_RESOURCE_NODE_IDS.length ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_AUTOMATION_RESOURCE_NODE_IDS.length ||
      !isRecord(value.frameData) || externalGold === null ||
      externalGold.manifest !==
        "assets/manifests/v5-fireseed-world-resource-nodes-v1.json") {
    throw new Error("Automation resource manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const resourceNodeId = CURRENT_AUTOMATION_RESOURCE_NODE_IDS[index];
    const bodyAssetId = AUTOMATION_RESOURCE_NODE_ASSET_IDS[index];
    if (!resourceNodeId || !bodyAssetId || !isRecord(record) ||
        record.resourceNodeId !== resourceNodeId ||
        record.bodyAssetId !== bodyAssetId ||
        typeof record.outputItemId !== "string" ||
        typeof record.contactShadowAssetId !== "string" ||
        typeof record.compactIconAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Automation resource record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData.body),
      parseFileReference(value.frameData["contact-shadow"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    nodeAssetIds: records.map(({ bodyAssetId }) => bodyAssetId),
    shadowAssetIds: records.map(
      ({ contactShadowAssetId }) => contactShadowAssetId
    ),
    nodeIconAssetIds: records.map(({ compactIconAssetId }) => compactIconAssetId)
  };
}

function parseAutomationItemManifest(
  bytes: Uint8Array
): AutomationItemManifest {
  const value = parseJson(bytes, "Automation item manifest");
  const externalGold = isRecord(value.externalGoldAuthority)
    ? value.externalGoldAuthority
    : null;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== AUTOMATION_ITEM_MANIFEST_ID ||
      value.status !== "production-ready-automation-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.holdPublished !== false ||
      value.currentCoverageCount !== CURRENT_AUTOMATION_ITEM_IDS.length + 1 ||
      value.newAtlasRecordCount !== CURRENT_AUTOMATION_ITEM_IDS.length ||
      !sameStringOrder(value.holdExcludedItemIds, HOLD_AUTOMATION_ITEM_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_AUTOMATION_ITEM_IDS.length ||
      !isRecord(value.frameData) || externalGold === null ||
      externalGold.manifest !== "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Automation item manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const itemId = CURRENT_AUTOMATION_ITEM_IDS[index];
    const worldAssetId = AUTOMATION_WORLD_ITEM_ASSET_IDS[index];
    const iconAssetId = AUTOMATION_SMALL_ICON_ASSET_IDS[index];
    if (!itemId || !worldAssetId || !iconAssetId || !isRecord(record) ||
        record.itemId !== itemId || record.worldAssetId !== worldAssetId ||
        record.iconAssetId !== iconAssetId ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Automation item record ${index} is invalid`);
    }
    return record;
  });
  return {
    frameDataReferences: [
      parseFileReference(value.frameData["world-items"]),
      parseFileReference(value.frameData["compact-icons"])
    ],
    worldAssetIds: records.map(({ worldAssetId }) => worldAssetId),
    iconAssetIds: records.map(({ iconAssetId }) => iconAssetId)
  };
}

function parseAutomationBuildingManifest(
  bytes: Uint8Array
): AutomationBuildingManifest {
  const value = parseJson(bytes, "Automation building manifest");
  const externalDeepMine = isRecord(value.externalDeepMineAuthority)
    ? value.externalDeepMineAuthority
    : null;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== AUTOMATION_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-automation-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.holdPublished !== false ||
      value.currentCoverageCount !== CURRENT_AUTOMATION_BUILDING_IDS.length + 1 ||
      value.newAtlasRecordCount !== CURRENT_AUTOMATION_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_AUTOMATION_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_AUTOMATION_BUILDING_IDS.length ||
      !isRecord(value.frameData) || externalDeepMine === null ||
      externalDeepMine.manifest !==
        "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Automation building manifest contract is invalid");
  }
  const records = value.records.map((record: unknown, index: number) => {
    const buildingId = CURRENT_AUTOMATION_BUILDING_IDS[index];
    if (!buildingId || !isRecord(record) || record.buildingId !== buildingId ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint) ||
        typeof record.bodyAssetId !== "string" ||
        typeof record.shadowAssetId !== "string" ||
        typeof record.catalogAssetId !== "string" ||
        record.productStatus !== "CURRENT-EXECUTABLE" ||
        record.runtimePublicationAllowed !== true) {
      throw new Error(`Automation building record ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      bodyAssetId: record.bodyAssetId,
      shadowAssetId: record.shadowAssetId,
      catalogAssetId: record.catalogAssetId
    } satisfies AutomationBuildingRecord;
  });
  return {
    records,
    frameDataReferences: [
      parseFileReference(value.frameData["world-body"]),
      parseFileReference(value.frameData["world-contact-shadow"]),
      parseFileReference(value.frameData["catalog-thumbnails"])
    ]
  };
}

function parseAutomationBuildingRoles(
  manifest: AutomationBuildingManifest,
  bodyBytes: Uint8Array,
  shadowBytes: Uint8Array,
  density: CurrentVisualDensity
): AutomationBuildingRoles {
  return {
    body: parseBuildingRole(
      bodyBytes,
      AUTOMATION_BUILDING_MANIFEST_ID,
      "Automation",
      "world-body",
      manifest.records.map(({ bodyAssetId }) => bodyAssetId),
      density
    ),
    shadow: parseBuildingRole(
      shadowBytes,
      AUTOMATION_BUILDING_MANIFEST_ID,
      "Automation",
      "world-contact-shadow",
      manifest.records.map(({ shadowAssetId }) => shadowAssetId),
      density
    )
  };
}

function combineAutomationBuildingFrames(
  manifest: AutomationBuildingManifest,
  roles: AutomationBuildingRoles
): readonly AutomationBuildingVisualFrame[] {
  return manifest.records.map((record, index) => {
    const body = roles.body.frames[index];
    const contactShadow = roles.shadow.frames[index];
    if (!body || !contactShadow || body.canonicalId !== record.buildingId ||
        contactShadow.canonicalId !== record.buildingId) {
      throw new Error(
        `Automation building role mapping is invalid: ${record.buildingId}`
      );
    }
    return { ...record, body, contactShadow };
  });
}

function parseSteamCoalResourceManifest(
  bytes: Uint8Array,
  density: CurrentVisualDensity
): SteamCoalResourceManifest {
  const value = parseJson(bytes, "Steam coal resource manifest");
  const bodySize = density === 1 ? [480, 120] as const : [960, 240] as const;
  const iconSize = density === 1 ? [224, 56] as const : [448, 112] as const;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== STEAM_COAL_RESOURCE_MANIFEST_ID ||
      value.familyId !== STEAM_COAL_RESOURCE_MANIFEST_ID ||
      value.status !== "ag05-consumable-later-era-four-wsi" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== false || value.runtimeIntegration !== false ||
      value.failClosed !== true || value.genericFallback !== null ||
      value.currentPublicResourceNodeCount !== LATER_ERA_RESOURCE_NODE_IDS.length ||
      !sameStringOrder(value.stableFrameOrder, LATER_ERA_RESOURCE_NODE_ASSET_IDS) ||
      !sameStringOrder(
        value.compactIconStableFrameOrder,
        LATER_ERA_RESOURCE_NODE_ASSET_IDS.map((id) => `${id}.compact-icon`)
      ) ||
      !isRecord(value.atlases) || !isRecord(value.compactIconAtlases)) {
    throw new Error("Steam coal resource manifest contract is invalid");
  }
  return {
    frameData: parseFileReference(value.frameData),
    compactIconFrameData: parseFileReference(value.compactIconFrameData),
    body: parseAtlasReference(value.atlases[`body@${density}x`], bodySize),
    shadow: parseAtlasReference(
      value.atlases[`contact-shadow@${density}x`],
      bodySize
    ),
    compactIcon: parseAtlasReference(
      value.compactIconAtlases[`body@${density}x`],
      iconSize
    )
  };
}

function frontierFrameDataRequests(
  publication: FrontierFramePublication,
  registryUrl: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array>[] {
  return publication.frameDataReferences.map((reference, index) =>
    fetchVerified(
      resolveV5RuntimeAssetUrl(reference.path, registryUrl),
      reference.sha256,
      fetchImpl,
      `${label} frame data ${index + 1}`
    )
  );
}

function parseFrontierBuildingRoles(
  manifest: FrontierBuildingManifest,
  bytes: Readonly<Record<"body" | "shadow" | "emissive" | "catalog" | "icon", Uint8Array>>,
  density: CurrentVisualDensity
): FrontierBuildingRoles {
  return parseBuildingRoles(
    manifest,
    FRONTIER_BUILDING_MANIFEST_ID,
    "Frontier",
    bytes,
    density
  );
}

function parseBuildingRoles(
  manifest: FrontierBuildingManifest,
  manifestId: string,
  label: string,
  bytes: Readonly<Record<"body" | "shadow" | "emissive" | "catalog" | "icon", Uint8Array>>,
  density: CurrentVisualDensity
): FrontierBuildingRoles {
  return {
    body: parseBuildingRole(bytes.body, manifestId, label, "world-body",
      manifest.records.map(({ bodyAssetId }) => bodyAssetId), density),
    shadow: parseBuildingRole(bytes.shadow, manifestId, label, "world-contact-shadow",
      manifest.records.map(({ shadowAssetId }) => shadowAssetId), density),
    emissive: parseBuildingRole(bytes.emissive, manifestId, label, "world-emissive",
      manifest.records.map(({ emissiveAssetId }) => emissiveAssetId), density),
    catalog: parseBuildingRole(bytes.catalog, manifestId, label, "catalog-thumbnails",
      manifest.records.map(({ catalogAssetId }) => catalogAssetId), density),
    icon: parseBuildingRole(bytes.icon, manifestId, label, "compact-icons",
      manifest.records.map(({ iconAssetId }) => iconAssetId), density)
  };
}

function parseBuildingRole(
  bytes: Uint8Array,
  manifestId: string,
  label: string,
  role: string,
  expectedAssetIds: readonly string[],
  density: CurrentVisualDensity
): { readonly frames: readonly ResourceFrameData[]; readonly atlas: AtlasReference } {
  const value = parseJson(bytes, `${label} building ${role} frame data`);
  if (value.schemaVersion !== 1 ||
      value.atlasId !== `atlas.sprite.${manifestId}` ||
      value.role !== role || !isRecord(value.densities)) {
    throw new Error(`${label} building ${role} contract is invalid`);
  }
  const oneX = value.densities["1x"];
  const twoX = value.densities["2x"];
  if (!isRecord(oneX) || !isRecord(twoX) || !Array.isArray(oneX.frames) ||
      !Array.isArray(twoX.frames) || oneX.frames.length !== expectedAssetIds.length ||
      twoX.frames.length !== expectedAssetIds.length) {
    throw new Error(`${label} building ${role} density records are invalid`);
  }
  const frames = expectedAssetIds.map((stableAssetId, index) => {
    const first = oneX.frames[index];
    const second = twoX.frames[index];
    if (!isRecord(first) || !isRecord(second) ||
        first.stableFrameId !== stableAssetId || second.stableFrameId !== stableAssetId ||
        typeof first.buildingId !== "string" || second.buildingId !== first.buildingId ||
        !isPair(first.logicalSize) || !isPair(second.logicalSize) ||
        !sameNumberPair(first.logicalSize, second.logicalSize) ||
        !isArrayRect(first.rect) || !isArrayRect(second.rect) ||
        !isPair(first.anchor) || !isPair(second.anchor)) {
      throw new Error(`${label} building ${role} frame ${index} is invalid`);
    }
    return {
      stableAssetId,
      canonicalId: first.buildingId,
      outputs: {
        "1x": densityOutput(first.logicalSize, first, 1),
        "2x": densityOutput(second.logicalSize, second, 2)
      }
    } satisfies ResourceFrameData;
  });
  const selected = density === 1 ? oneX : twoX;
  if (!isPair(selected.atlas?.size)) {
    throw new Error(`${label} building ${role} atlas is invalid`);
  }
  return { frames, atlas: parseAtlasReference(selected.atlas, selected.atlas.size) };
}

function combineFrontierBuildingFrames(
  manifest: FrontierBuildingManifest,
  roles: FrontierBuildingRoles
): readonly FrontierBuildingVisualFrame[] {
  return combinePublishedBuildingFrames(manifest, roles, "Frontier");
}

function combinePublishedBuildingFrames(
  manifest: FrontierBuildingManifest,
  roles: FrontierBuildingRoles,
  label: string
): readonly FrontierBuildingVisualFrame[] {
  return manifest.records.flatMap((record, index) => {
    const body = roles.body.frames[index];
    const contactShadow = roles.shadow.frames[index];
    const emissive = roles.emissive.frames[index];
    const compactIcon = roles.icon.frames[index];
    const catalog = roles.catalog.frames[index];
    if (!body || !contactShadow || !emissive || !compactIcon || !catalog ||
        [body, contactShadow, emissive, compactIcon, catalog].some(
          ({ canonicalId }) => canonicalId !== record.buildingId
        )) {
      throw new Error(`${label} building role mapping is invalid: ${record.buildingId}`);
    }
    if (record.productStatus === "HOLD") return [];
    return [{
      buildingId: record.buildingId,
      assetSetId: record.assetSetId,
      footprint: record.footprint,
      body,
      contactShadow,
      emissive,
      compactIcon
    } satisfies FrontierBuildingVisualFrame];
  });
}

function parseLightingBuildingManifest(bytes: Uint8Array) {
  const value = parseJson(bytes, "standalone lighting building manifest");
  const renderLayerContract = isRecord(value.renderLayerContract)
    ? value.renderLayerContract
    : null;
  if (value.schemaVersion !== 1 || value.manifestId !== LIGHTING_BUILDING_MANIFEST_ID ||
      value.familyId !== LIGHTING_BUILDING_MANIFEST_ID ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      !Array.isArray(value.records) || value.records.length !== 2 ||
      !isRecord(value.frameData) || renderLayerContract === null ||
      renderLayerContract.localLightMaskPlacement !==
        "above-ground-below-all-world-identities" ||
      !sameStringOrder(renderLayerContract.fixedRenderStackBottomToTop, [
        "terrain-surface", "local-light-mask", "contact-shadow",
        "building-identity", "emissive-mask", "flame", "functional-overlays"
      ])) {
    throw new Error("standalone lighting building manifest contract is invalid");
  }
  return { frameData: parseFileReference(value.frameData) };
}

function parseSpecializedExtractorManifest(
  bytes: Uint8Array,
  density: CurrentVisualDensity
) {
  const value = parseJson(bytes, "specialized extractor manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== SPECIALIZED_EXTRACTOR_MANIFEST_ID ||
      value.familyId !== SPECIALIZED_EXTRACTOR_MANIFEST_ID ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.fallback !== null || !isRecord(value.assetRegistry) ||
      !isRecord(value.frameData) ||
      !isRecord(value.atlases) || !Array.isArray(value.records) ||
      value.records.length !== CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS.length) {
    throw new Error("specialized extractor manifest contract is invalid");
  }
  for (const [index, buildingId] of CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS.entries()) {
    const record = value.records[index];
    const assetSetId = CURRENT_SPECIALIZED_EXTRACTOR_ASSET_SET_IDS[index];
    const footprint = CURRENT_SPECIALIZED_EXTRACTOR_FOOTPRINTS[index];
    if (!isRecord(record) || record.buildingId !== buildingId ||
        record.assetSetId !== assetSetId || !isPair(record.footprint) ||
        !footprint || !sameNumberPair(record.footprint, footprint) ||
        !isRecord(record.roles) || record.roles.identity !== assetSetId ||
        record.roles.contactShadow !== `${assetSetId}.contact-shadow` ||
        record.roles.catalogThumbnail !== `${assetSetId}.catalog-thumbnail` ||
        record.roles.compactIcon !== `${assetSetId}.compact-icon`) {
      throw new Error(`specialized extractor manifest record is invalid: ${buildingId}`);
    }
  }
  return {
    assetRegistry: parseFileReference(value.assetRegistry),
    frameData: parseFileReference(value.frameData),
    worldBody: parseAtlasReference(
      value.atlases[`world-body@${density}x`],
      density === 1 ? [480, 120] : [960, 240]
    ),
    worldShadow: parseAtlasReference(
      value.atlases[`world-contact-shadow@${density}x`],
      density === 1 ? [480, 120] : [960, 240]
    ),
    catalogBody: parseAtlasReference(
      value.atlases[`catalog-thumbnail@${density}x`],
      density === 1 ? [640, 160] : [1280, 320]
    ),
    compactIconBody: parseAtlasReference(
      value.atlases[`compact-icon@${density}x`],
      density === 1 ? [224, 56] : [448, 112]
    )
  } satisfies SpecializedExtractorManifest;
}

function parseSplitterManifest(
  bytes: Uint8Array,
  density: CurrentVisualDensity
): SpecializedExtractorManifest {
  const value = parseJson(bytes, "three/four-phase splitter manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== SPLITTER_MANIFEST_ID ||
      value.familyId !== SPLITTER_MANIFEST_ID || value.productionCutout !== true ||
      value.ag05Consumable !== true || value.runtimePublication !== true ||
      value.failClosed !== true || value.fallback !== null ||
      !isRecord(value.productPacket) ||
      value.productPacket.path !==
        "docs/game-design/v5/data/three-four-phase-splitters-v1.json" ||
      value.productPacket.sha256 !==
        "64a432473106ebba78bb20844c5fbdc4350965900113adc1e2ef86164a334263" ||
      !sameStringOrder(value.removedIds, REMOVED_PRECISION_SPLITTER_IDS) ||
      !isRecord(value.assetRegistry) || !isRecord(value.frameData) ||
      !isRecord(value.atlases) || !Array.isArray(value.records) ||
      value.records.length !== CURRENT_SPLITTER_BUILDING_IDS.length) {
    throw new Error("three/four-phase splitter manifest contract is invalid");
  }
  for (const [index, buildingId] of CURRENT_SPLITTER_BUILDING_IDS.entries()) {
    const record = value.records[index];
    const assetSetId = CURRENT_SPLITTER_ASSET_SET_IDS[index];
    const footprint = CURRENT_SPLITTER_FOOTPRINTS[index];
    if (!isRecord(record) || record.buildingId !== buildingId ||
        record.assetSetId !== assetSetId || !footprint ||
        !sameNumberPair(record.footprint, footprint) || !isRecord(record.roles) ||
        record.roles.identity !== assetSetId ||
        record.roles.contactShadow !== `${assetSetId}.contact-shadow` ||
        record.roles.catalogThumbnail !== `${assetSetId}.catalog-thumbnail` ||
        record.roles.compactIcon !== `${assetSetId}.compact-icon`) {
      throw new Error(`three/four-phase splitter manifest record is invalid: ${buildingId}`);
    }
  }
  return {
    assetRegistry: parseFileReference(value.assetRegistry),
    frameData: parseFileReference(value.frameData),
    worldBody: parseAtlasReference(
      value.atlases[`world-body@${density}x`],
      density === 1 ? [240, 120] : [480, 240]
    ),
    worldShadow: parseAtlasReference(
      value.atlases[`world-contact-shadow@${density}x`],
      density === 1 ? [240, 120] : [480, 240]
    ),
    catalogBody: parseAtlasReference(
      value.atlases[`catalog-thumbnail@${density}x`],
      density === 1 ? [320, 160] : [640, 320]
    ),
    compactIconBody: parseAtlasReference(
      value.atlases[`compact-icon@${density}x`],
      density === 1 ? [112, 56] : [224, 112]
    )
  };
}

function parseBuildingManifest(bytes: Uint8Array, density: CurrentVisualDensity) {
  const value = parseJson(bytes, "building identity manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== BUILDING_MANIFEST_ID ||
      value.familyId !== BUILDING_MANIFEST_ID || value.productionCutout !== true ||
      value.ag05Consumable !== true || value.failClosed !== true ||
      !Array.isArray(value.worldStableIds) || value.worldStableIds.length !== 9 ||
      !Array.isArray(value.catalogStableIds) || value.catalogStableIds.length !== 10 ||
      !isRecord(value.frameData) || !isRecord(value.atlases)) {
    throw new Error("building identity manifest contract is invalid");
  }
  return {
    frameData: parseFileReference(value.frameData),
    worldBody: parseAtlasReference(value.atlases[`world-body@${density}x`], density === 1 ? [880, 352] : [1760, 704]),
    worldShadow: parseAtlasReference(value.atlases[`world-contact-shadow@${density}x`], density === 1 ? [880, 352] : [1760, 704]),
    worldEmissive: parseAtlasReference(value.atlases[`world-emissive@${density}x`], density === 1 ? [880, 352] : [1760, 704]),
    catalogBody: parseAtlasReference(value.atlases[`catalog-body@${density}x`], density === 1 ? [1440, 576] : [2880, 1152])
  };
}

function parseNativeRoleFrameData(
  bytes: Uint8Array,
  atlasId: string,
  role: string,
  expectedIds: readonly string[],
  canonicalKey: "resourceNodeId" | "itemId",
  density: CurrentVisualDensity
): { readonly frames: readonly ResourceFrameData[]; readonly atlas: AtlasReference } {
  const value = parseJson(bytes, `${role} frame data`);
  if (value.schemaVersion !== 1 ||
      value.atlasId !== `atlas.sprite.${atlasId}` ||
      value.role !== role || !sameStringOrder(value.stableFrameOrder, expectedIds) ||
      !isRecord(value.densities)) {
    throw new Error(`${role} frame-data contract is invalid`);
  }
  const densityRecords = value.densities;
  const records = ([1, 2] as const).map((scale) => densityRecords[`${scale}x`]);
  if (records.some((record) => !isRecord(record))) {
    throw new Error(`${role} density records are invalid`);
  }
  const [oneX, twoX] = records as [Record<string, any>, Record<string, any>];
  if (!isPair(oneX.logicalFrameSize) || !isPair(twoX.logicalFrameSize) ||
      oneX.logicalFrameSize[0] !== twoX.logicalFrameSize[0] ||
      oneX.logicalFrameSize[1] !== twoX.logicalFrameSize[1] ||
      !Array.isArray(oneX.frames) || !Array.isArray(twoX.frames) ||
      oneX.frames.length !== expectedIds.length || twoX.frames.length !== expectedIds.length) {
    throw new Error(`${role} frame geometry is invalid`);
  }
  const frames = expectedIds.map((stableAssetId, index) => {
    const first = oneX.frames[index];
    const second = twoX.frames[index];
    const firstAssetId = isRecord(first)
      ? first.stableFrameId ?? first.stableAssetId
      : null;
    const secondAssetId = isRecord(second)
      ? second.stableFrameId ?? second.stableAssetId
      : null;
    if (!isRecord(first) || !isRecord(second) ||
        firstAssetId !== stableAssetId || secondAssetId !== stableAssetId ||
        typeof first[canonicalKey] !== "string" ||
        second[canonicalKey] !== first[canonicalKey] ||
        !isArrayRect(first.rect) || !isArrayRect(second.rect) ||
        !isPair(first.anchor) || !isPair(second.anchor)) {
      throw new Error(`${role} frame ${index} is invalid`);
    }
    return {
      stableAssetId,
      canonicalId: first[canonicalKey],
      outputs: {
        "1x": densityOutput(oneX.logicalFrameSize, first, 1),
        "2x": densityOutput(twoX.logicalFrameSize, second, 2)
      }
    } satisfies ResourceFrameData;
  });
  const selected = density === 1 ? oneX : twoX;
  const atlasSize = selected.atlas?.size;
  if (!isPair(atlasSize)) throw new Error(`${role} atlas size is invalid`);
  return {
    frames,
    atlas: parseAtlasReference(selected.atlas, atlasSize)
  };
}

export function parseAutomationNativeRoleFrameData(
  bytes: Uint8Array,
  atlasId: string,
  role: string,
  expectedIds: readonly string[],
  canonicalKey: "resourceNodeId" | "itemId",
  density: CurrentVisualDensity
): { readonly frames: readonly ResourceFrameData[]; readonly atlas: AtlasReference } {
  const value = parseJson(bytes, `Automation ${role} frame data`);
  if (value.schemaVersion !== 1 ||
      value.atlasId !== `atlas.sprite.${atlasId}` ||
      value.role !== role ||
      !sameStringOrder(value.stableFrameOrder, expectedIds) ||
      !isRecord(value.densities)) {
    throw new Error(`Automation ${role} frame-data contract is invalid`);
  }
  const oneX = value.densities["1x"];
  const twoX = value.densities["2x"];
  if (!isRecord(oneX) || !isRecord(twoX) ||
      oneX.densityScale !== 1 || twoX.densityScale !== 2 ||
      oneX.padding !== 4 || twoX.padding !== 8 ||
      !isPair(oneX.cellSize) || !isPair(twoX.cellSize) ||
      !Array.isArray(oneX.frames) || !Array.isArray(twoX.frames) ||
      oneX.frames.length !== expectedIds.length ||
      twoX.frames.length !== expectedIds.length) {
    throw new Error(`Automation ${role} density records are invalid`);
  }
  const frames = expectedIds.map((stableAssetId, index) => {
    const first = oneX.frames[index];
    const second = twoX.frames[index];
    if (!isRecord(first) || !isRecord(second) ||
        first.stableFrameId !== stableAssetId ||
        second.stableFrameId !== stableAssetId ||
        first.densityScale !== 1 || second.densityScale !== 2 ||
        typeof first[canonicalKey] !== "string" ||
        second[canonicalKey] !== first[canonicalKey] ||
        !isPair(first.logicalSize) || !isPair(second.logicalSize) ||
        !sameNumberPair(first.logicalSize, second.logicalSize) ||
        !isArrayRect(first.rect) || !isArrayRect(second.rect) ||
        first.rect[2] !== first.logicalSize[0] ||
        first.rect[3] !== first.logicalSize[1] ||
        second.rect[2] !== second.logicalSize[0] * 2 ||
        second.rect[3] !== second.logicalSize[1] * 2 ||
        oneX.cellSize[0] !== first.logicalSize[0] + 8 ||
        oneX.cellSize[1] !== first.logicalSize[1] + 8 ||
        twoX.cellSize[0] !== second.logicalSize[0] * 2 + 16 ||
        twoX.cellSize[1] !== second.logicalSize[1] * 2 + 16 ||
        !isPair(first.anchor) || !isPair(second.anchor) ||
        !sameNumberPair(first.anchor, second.anchor)) {
      throw new Error(`Automation ${role} frame ${index} is invalid`);
    }
    return {
      stableAssetId,
      canonicalId: first[canonicalKey],
      outputs: {
        "1x": densityOutput(first.logicalSize, first, 1),
        "2x": densityOutput(second.logicalSize, second, 2)
      }
    } satisfies ResourceFrameData;
  });
  const selected = density === 1 ? oneX : twoX;
  if (!isPair(selected.atlas?.size)) {
    throw new Error(`Automation ${role} atlas is invalid`);
  }
  return {
    frames,
    atlas: parseAtlasReference(selected.atlas, selected.atlas.size)
  };
}

function densityOutput(
  logicalSize: readonly [number, number],
  frame: Record<string, any>,
  density: CurrentVisualDensity
): ResourceFrameData["outputs"]["1x"] {
  return {
    densityScale: density,
    logicalSize,
    atlasRect: {
      x: frame.rect[0], y: frame.rect[1],
      w: frame.rect[2], h: frame.rect[3]
    },
    anchor: frame.anchor
  };
}

async function loadLightingBuildingWorldFrames(
  bytes: Uint8Array,
  _manifest: ReturnType<typeof parseLightingBuildingManifest>,
  registryUrl: string,
  fetchImpl: typeof fetch,
  density: CurrentVisualDensity
): Promise<readonly CurrentBuildingIdentityVisual[]> {
  const value = parseJson(bytes, "standalone lighting building frame data");
  if (value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1" ||
      !Array.isArray(value.records) || value.records.length !== 2 ||
      !isRecord(value.roles)) {
    throw new Error("standalone lighting building frame-data contract is invalid");
  }
  const roles = ["identity", "contact-shadow", "emissive-mask"] as const;
  const parsed = roles.map((role) => parseLightingRole(value.roles[role], role, density));
  const atlases = await Promise.all(parsed.map((role) =>
    loadAtlas(role.atlas, registryUrl, fetchImpl, `standalone lighting ${role.role}`)
  ));
  return value.records.map((record: unknown, index: number) => {
    if (!isRecord(record) || typeof record.buildingId !== "string" ||
        typeof record.assetSetId !== "string" || !isPair(record.footprint)) {
      throw new Error(`standalone lighting building record ${index} is invalid`);
    }
    const frames = parsed.map((role) => role.frames[index]);
    if (frames.some((frame) => !frame || frame.canonicalId !== record.buildingId)) {
      throw new Error(`standalone lighting building role mapping ${index} is invalid`);
    }
    return {
      buildingId: record.buildingId,
      assetId: record.assetSetId,
      footprint: record.footprint,
      body: textureFrame(atlases[0]!, frames[0]!, density, 1),
      contactShadow: textureFrame(atlases[1]!, frames[1]!, density, 1),
      emissive: null
    } satisfies CurrentBuildingIdentityVisual;
  });
}

function parseLightingRole(value: unknown, role: string, density: CurrentVisualDensity) {
  if (!isRecord(value) || !isRecord(value["1x"]) || !isRecord(value["2x"])) {
    throw new Error(`standalone lighting ${role} role is invalid`);
  }
  const records = value as Record<"1x" | "2x", Record<string, any>>;
  const frameIds = ["building.fireseed.torch", "building.fireseed.campfire"] as const;
  const frames = frameIds.map((buildingId, index) => {
    const first = records["1x"].frames?.[index];
    const second = records["2x"].frames?.[index];
    if (!isRecord(first) || !isRecord(second) ||
        first.buildingId !== buildingId || second.buildingId !== buildingId ||
        !isArrayRect(first.rect) || !isArrayRect(second.rect) ||
        !isPair(first.anchor) || !isPair(second.anchor) ||
        !isPair(records["1x"].logicalFrameSize) ||
        !isPair(records["2x"].logicalFrameSize)) {
      throw new Error(`standalone lighting ${role} frame ${index} is invalid`);
    }
    return {
      stableAssetId: first.stableFrameId,
      canonicalId: buildingId,
      outputs: {
        "1x": densityOutput(records["1x"].logicalFrameSize, first, 1),
        "2x": densityOutput(records["2x"].logicalFrameSize, second, 2)
      }
    } satisfies ResourceFrameData;
  });
  const selected = records[`${density}x`];
  if (!isPair(selected.atlas?.size)) {
    throw new Error(`standalone lighting ${role} atlas is invalid`);
  }
  return {
    role,
    frames,
    atlas: parseAtlasReference(selected.atlas, selected.atlas.size)
  };
}

function parseResourceFrameData(
  bytes: Uint8Array,
  atlasId: string,
  expectedIds: readonly string[],
  density: CurrentVisualDensity
): readonly ResourceFrameData[] {
  const value = parseJson(bytes, "frame data");
  if (value.schemaVersion !== 1 || value.atlasId !== atlasId ||
      !sameStringOrder(value.stableFrameOrder, expectedIds) ||
      !Array.isArray(value.frames) || value.frames.length !== expectedIds.length) {
    throw new Error(`current frame-data contract is invalid: ${atlasId}`);
  }
  return value.frames.map((entry: unknown, index: number) => {
    if (!isRecord(entry) || entry.stableAssetId !== expectedIds[index] ||
        typeof entry.canonicalId !== "string" || !isRecord(entry.outputs)) {
      throw new Error(`current frame-data entry ${index} is invalid`);
    }
    for (const expectedDensity of [1, 2] as const) {
      const output = entry.outputs[`${expectedDensity}x`];
      if (!isRecord(output) || output.densityScale !== expectedDensity ||
          !isPair(output.logicalSize) || !isPair(output.anchor) ||
          !isRect(output.atlasRect)) {
        throw new Error(`current frame-data density ${expectedDensity} is invalid`);
      }
    }
    void density;
    return entry as unknown as ResourceFrameData;
  });
}

function parseWorldResourceFrameData(
  bytes: Uint8Array,
  expectedIds: readonly string[]
): readonly ResourceFrameData[] {
  const value = parseJson(bytes, "world resource frame data");
  if (value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-fireseed-world-resource-nodes-v1" ||
      !sameStringOrder(value.stableFrameOrder, expectedIds) ||
      !Array.isArray(value.frames) || value.frames.length !== expectedIds.length) {
    throw new Error("world resource frame-data contract is invalid");
  }
  return value.frames.map((entry: unknown, index: number) => {
    if (!isRecord(entry) || entry.stableAssetId !== expectedIds[index] ||
        typeof entry.canonicalId !== "string" || !isPair(entry.logicalSize) ||
        !isPair(entry.anchor) || !isRecord(entry.densities)) {
      throw new Error(`world resource frame-data entry ${index} is invalid`);
    }
    const outputs: Record<string, unknown> = {};
    for (const density of [1, 2] as const) {
      const densityRecord = entry.densities[`${density}x`];
      if (!isRecord(densityRecord) || densityRecord.densityScale !== density ||
          !isRect(densityRecord.atlasRect)) {
        throw new Error(`world resource frame density ${density} is invalid`);
      }
      outputs[`${density}x`] = {
        densityScale: density,
        logicalSize: entry.logicalSize,
        atlasRect: densityRecord.atlasRect,
        anchor: entry.anchor
      };
    }
    return {
      stableAssetId: entry.stableAssetId,
      canonicalId: entry.canonicalId,
      outputs
    } as ResourceFrameData;
  });
}

function parseSteamCoalResourceIconFrameData(
  bytes: Uint8Array
): readonly ResourceFrameData[] {
  const value = parseJson(bytes, "Steam coal compact-icon frame data");
  const expectedIds = LATER_ERA_RESOURCE_NODE_ASSET_IDS.map(
    (id) => `${id}.compact-icon`
  );
  if (value.schemaVersion !== 1 ||
      value.atlasId !==
        "atlas.sprite.v5-fireseed-world-resource-nodes-v1.compact-icons" ||
      value.status !== "ag05-consumable" ||
      !sameStringOrder(value.stableFrameOrder, expectedIds) ||
      !sameNumberPair(value.logicalSize, [48, 48]) ||
      !Array.isArray(value.frames) || value.frames.length !== expectedIds.length) {
    throw new Error("Steam coal compact-icon frame-data contract is invalid");
  }
  return value.frames.map((entry: unknown, index: number) => {
    const expectedAssetId = expectedIds[index];
    const expectedResourceNodeId = LATER_ERA_RESOURCE_NODE_IDS[index];
    if (!isRecord(entry) || entry.stableAssetId !== expectedAssetId ||
        entry.resourceNodeId !== expectedResourceNodeId ||
        !isRecord(entry.densities)) {
      throw new Error(`Steam coal compact-icon frame ${index} is invalid`);
    }
    const outputs: Record<string, unknown> = {};
    for (const density of [1, 2] as const) {
      const densityRecord = entry.densities[`${density}x`];
      if (!isRecord(densityRecord) || densityRecord.densityScale !== density ||
          !isRect(densityRecord.atlasRect) ||
          densityRecord.atlasRect.w !== 48 * density ||
          densityRecord.atlasRect.h !== 48 * density) {
        throw new Error(
          `Steam coal compact-icon frame ${index} ${density}x is invalid`
        );
      }
      outputs[`${density}x`] = {
        densityScale: density,
        logicalSize: [48, 48],
        atlasRect: densityRecord.atlasRect,
        anchor: [0.5, 0.5]
      };
    }
    return {
      stableAssetId: expectedAssetId!,
      canonicalId: expectedResourceNodeId!,
      outputs
    } as ResourceFrameData;
  });
}

function parseBuildingFrameData(bytes: Uint8Array): {
  readonly worldFrames: readonly BuildingWorldFrameData[];
} {
  const value = parseJson(bytes, "building identity frame data");
  if (value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-fireseed-building-identities-v1" ||
      !Array.isArray(value.frames) || value.frames.length !== 9) {
    throw new Error("building identity frame-data contract is invalid");
  }
  const worldFrames = value.frames.map((entry: unknown, index: number) => {
    if (!isRecord(entry) || typeof entry.buildingId !== "string" ||
        typeof entry.stableAssetId !== "string" || !isPair(entry.footprint) ||
        !isPair(entry.logicalSize) || !isPair(entry.anchor) ||
        !isRecord(entry.densities)) {
      throw new Error(`building identity world frame ${index} is invalid`);
    }
    for (const density of [1, 2] as const) {
      const densityRecord = entry.densities[`${density}x`];
      if (!isRecord(densityRecord) || densityRecord.densityScale !== density ||
          !isRect(densityRecord.atlasRect)) {
        throw new Error(`building identity density ${density} is invalid`);
      }
    }
    return entry as unknown as BuildingWorldFrameData;
  });
  return { worldFrames };
}

function buildingTextureFrameInput(
  frame: BuildingWorldFrameData,
  density: CurrentVisualDensity
): ResourceFrameData {
  return {
    stableAssetId: frame.stableAssetId,
    canonicalId: frame.buildingId,
    outputs: {
      "1x": {
        densityScale: 1,
        logicalSize: frame.logicalSize,
        atlasRect: frame.densities["1x"].atlasRect,
        anchor: frame.anchor
      },
      "2x": {
        densityScale: 2,
        logicalSize: frame.logicalSize,
        atlasRect: frame.densities["2x"].atlasRect,
        anchor: frame.anchor
      }
    }
  };
}

function textureFrame(
  atlas: Awaited<ReturnType<typeof loadAtlas>>,
  frame: ResourceFrameData,
  density: CurrentVisualDensity,
  logicalDivisor: number
): TextureFrame {
  const output = frame.outputs[`${density}x`];
  const rect = output.atlasRect;
  const texture = new Texture({
    source: atlas.texture.source,
    frame: new Rectangle(rect.x, rect.y, rect.w, rect.h)
  });
  texture.source.scaleMode = "nearest";
  return {
    texture,
    logicalSize: [
      output.logicalSize[0] / logicalDivisor,
      output.logicalSize[1] / logicalDivisor
    ],
    anchor: [output.anchor[0], output.anchor[1]]
  };
}

async function loadAtlas(
  reference: AtlasReference,
  registryUrl: string,
  fetchImpl: typeof fetch,
  label: string
) {
  const bytes = await fetchVerified(
    resolveV5RuntimeAssetUrl(reference.path, registryUrl),
    reference.sha256,
    fetchImpl,
    label
  );
  const blobBytes = new Uint8Array(bytes.byteLength);
  blobBytes.set(bytes);
  const blobUrl = URL.createObjectURL(new Blob([blobBytes], { type: "image/png" }));
  let texture: Texture;
  try {
    texture = await Assets.load<Texture>({ src: blobUrl, parser: "texture" });
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw new Error(`${label} decode failed`, { cause: error });
  }
  texture.source.label = blobUrl;
  if (texture.width !== reference.size[0] || texture.height !== reference.size[1]) {
    Cache.remove(blobUrl);
    texture.destroy(true);
    URL.revokeObjectURL(blobUrl);
    throw new Error(`${label} dimensions are invalid`);
  }
  texture.source.scaleMode = "nearest";
  return { texture, bytes };
}

async function fetchVerified(
  url: string,
  expectedHash: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array> {
  const response = await fetchImpl(url, { cache: "default" });
  if (!response.ok) throw new Error(`${label} request returned ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const actual = await sha256(bytes);
  if (actual !== expectedHash) throw new Error(`${label} hash mismatch: ${actual}`);
  return bytes;
}

function parseFileReference(value: unknown): { readonly path: string; readonly sha256: string } {
  if (!isRecord(value)) throw new Error("current file reference is invalid");
  return {
    path: safeAssetPath(value.path, "file reference"),
    sha256: requireHash(value.sha256, "file reference")
  };
}

function parseAtlasReference(value: unknown, expectedSize: readonly [number, number]): AtlasReference {
  if (!isRecord(value) || !isPair(value.size) ||
      value.size[0] !== expectedSize[0] || value.size[1] !== expectedSize[1]) {
    throw new Error("current atlas reference is invalid");
  }
  return {
    path: safeAssetPath(value.path, "atlas"),
    sha256: requireHash(value.sha256, "atlas"),
    size: [value.size[0], value.size[1]]
  };
}

function safeAssetPath(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.startsWith("assets/") || value.includes("..") ||
      value.includes("/private/tmp") || value.includes("/var/folders")) {
    throw new Error(`${label} path is invalid`);
  }
  return value;
}

function requireHash(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${label} hash is invalid`);
  }
  return value;
}

function parseJson(bytes: Uint8Array, label: string): Record<string, any> {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (isRecord(value)) return value;
  } catch (error) {
    throw new Error(`${label} is not valid JSON`, { cause: error });
  }
  throw new Error(`${label} must be an object`);
}

function isRect(value: unknown): value is { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  if (!isRecord(value)) return false;
  return Number.isInteger(value.x) && value.x >= 0 &&
    Number.isInteger(value.y) && value.y >= 0 &&
    Number.isInteger(value.w) && value.w > 0 &&
    Number.isInteger(value.h) && value.h > 0;
}

function isArrayRect(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 &&
    value.every((entry) => Number.isSafeInteger(entry) && entry >= 0) &&
    value[2] > 0 && value[3] > 0;
}

function isPair(value: unknown): value is readonly [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    value.every((entry) => typeof entry === "number" && Number.isFinite(entry));
}

function sameNumberPair(
  value: unknown,
  expected: readonly [number, number]
): boolean {
  return isPair(value) && value[0] === expected[0] && value[1] === expected[1];
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sameStringOrder(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function sameStringSet(value: readonly string[], expected: readonly string[]): boolean {
  return value.length === expected.length &&
    new Set(value).size === value.length &&
    expected.every((entry) => value.includes(entry));
}

function preferredDensity(): CurrentVisualDensity {
  return typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1;
}

function hasCustomOptions(options: LoadOptions): boolean {
  return options.registryUrl !== undefined || options.fetchImpl !== undefined ||
    options.density !== undefined;
}
