import type { BuildingDefinition, ItemStackDefinition } from "../../content-model";
import { AUTOMATION_RECIPES } from "./recipes";

const HELD_AUTOMATION_ITEM_IDS = new Set([
  "item.automation.programmable-sorter-core",
  "item.automation.maintenance-drone-kit",
  "item.automation.blueprint-matrix",
  "item.automation.automated-warehouse-pod",
  "item.automation.diagnostic-relay",
  "item.automation.remote-repair-package",
  "item.automation.safety-model-capsule",
  "item.automation.regional-control-key"
]);

const HELD_AUTOMATION_RECIPE_IDS = new Set([
  "recipe.automation.programmable-sorter-core",
  "recipe.automation.maintenance-drone-kit",
  "recipe.automation.blueprint-matrix",
  "recipe.automation.automated-warehouse-pod",
  "recipe.automation.diagnostic-relay",
  "recipe.automation.remote-repair-package",
  "recipe.automation.safety-model-capsule",
  "recipe.automation.regional-control-key",
  "recipe.automation.alternate-control-cabinet"
]);

export const AUTOMATION_BUILDINGS: readonly BuildingDefinition[] = Object.freeze([
  building({"id":"building.extractor.deep-mine","runtimeKind":"extractor","behavior":"extract.resource","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.rare-earth-ore"]}],"extractionCoverage":{"sourceCells":"footprint","minSources":4,"maxSources":4,"requireSameResourceNodeId":true,"supportedGroupIds":["extraction-group.automation.rare-earth-ore"]},"supportedRecipeIds":[],"assetSetId":"asset.building.extractor.deep-mine","unlockTechnologyId":"technology.automation.gather.01-deep-scanning","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.electric.motor-stator","amount":6},{"itemId":"item.electric.power-unit","amount":4},{"itemId":"item.electric.substation-busbar","amount":2}]}),
  building({"id":"building.automation.precision-refiner","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":0,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.gold-ore"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":0,"back":-1},"acceptsItemIds":["item.automation.gold-contact"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.gold-contact"],"assetSetId":"asset.building.automation.precision-refiner","unlockTechnologyId":"technology.automation.research.01-precision-refining","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.electric.relay-core","amount":4},{"itemId":"item.electric.power-unit","amount":2},{"itemId":"item.electric.substation-busbar","amount":2}]}),
  building({"id":"building.automation.magnet-sinterer","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.automation.cobalt-ore","item.automation.rare-earth-ore"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.rare-earth-magnet"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.rare-earth-magnet"],"assetSetId":"asset.building.automation.magnet-sinterer","unlockTechnologyId":"technology.automation.research.01-precision-refining","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.electric.motor-stator","amount":4},{"itemId":"item.electric.substation-busbar","amount":2},{"itemId":"item.electric.power-unit","amount":2}]}),
  building({"id":"building.automation.cell-plant","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.automation.cobalt-ore","item.automation.lithium-brine","item.automation.optical-crystal"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.cobalt-alloy","item.automation.lithium-cell"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.cobalt-alloy","recipe.automation.lithium-cell"],"assetSetId":"asset.building.automation.cell-plant","unlockTechnologyId":"technology.automation.research.02-magnetic-sintering","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.gold-contact","amount":4},{"itemId":"item.automation.rare-earth-magnet","amount":4},{"itemId":"item.electric.power-unit","amount":2}]}),
  building({"id":"building.automation.polymer-reactor","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.automation.optical-crystal","item.automation.polymer-feedstock","item.gold-ore"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.gold-contact","item.automation.optical-glass","item.automation.polymer-resin"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.alternate-gold-contact","recipe.automation.optical-glass","recipe.automation.polymer-resin"],"assetSetId":"asset.building.automation.polymer-reactor","unlockTechnologyId":"technology.automation.research.03-battery-chemistry","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.cobalt-alloy","amount":4},{"itemId":"item.automation.lithium-cell","amount":4},{"itemId":"item.electric.power-conduit","amount":2}]}),
  building({"id":"building.automation.circuit-assembler","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.automation.cobalt-alloy","item.automation.control-circuit","item.automation.gold-contact","item.automation.lithium-cell","item.automation.rare-earth-magnet","item.automation.sensor-module"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.control-circuit","item.automation.machine-vision-core","item.automation.robot-chassis","item.automation.sensor-module"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.control-circuit","recipe.automation.machine-vision-core","recipe.automation.robot-chassis","recipe.automation.sensor-module"],"assetSetId":"asset.building.automation.circuit-assembler","unlockTechnologyId":"technology.automation.build.02-servo-handling","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.gold-contact","amount":4},{"itemId":"item.automation.rare-earth-magnet","amount":4},{"itemId":"item.electric.relay-core","amount":2}]}),
  building({"id":"building.automation.mechatronics-bay","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":2},"acceptsItemIds":["item.automation.cobalt-alloy","item.automation.lithium-cell","item.automation.optical-glass"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.logic-array","item.automation.servo-motor"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.logic-array","recipe.automation.servo-motor"],"assetSetId":"asset.building.automation.mechatronics-bay","unlockTechnologyId":"technology.automation.build.03-automated-storage","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.cobalt-alloy","amount":4},{"itemId":"item.automation.sensor-module","amount":4},{"itemId":"item.electric.motor-stator","amount":2}]}),
  building({"id":"building.automation.knowledge-compiler","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":2,"back":0},{"right":0,"back":1},{"right":1,"back":1},{"right":2,"back":1},{"right":0,"back":2},{"right":1,"back":2},{"right":2,"back":2}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":3},"acceptsItemIds":["item.automation.actuator-joint","item.automation.gold-contact","item.automation.memory-wafer","item.automation.optical-glass","item.automation.polymer-resin"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":2,"back":-1},"acceptsItemIds":["item.automation.actuator-joint","item.automation.control-circuit","item.automation.knowledge-carrier","item.automation.memory-wafer","item.automation.robot-chassis"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.actuator-joint","recipe.automation.alternate-control-circuit","recipe.automation.alternate-robot-chassis","recipe.automation.knowledge-carrier","recipe.automation.memory-wafer"],"assetSetId":"asset.building.automation.knowledge-compiler","unlockTechnologyId":"technology.automation.build.04-data-trunks","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.robot-chassis","amount":4},{"itemId":"item.automation.machine-vision-core","amount":2},{"itemId":"item.automation.logic-array","amount":2}]}),
  building({"id":"building.automation.control-center","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":2,"back":0},{"right":0,"back":1},{"right":1,"back":1},{"right":2,"back":1},{"right":0,"back":2},{"right":1,"back":2},{"right":2,"back":2}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":3},"acceptsItemIds":["item.automation.automated-warehouse-pod","item.automation.control-cabinet","item.automation.machine-vision-core","item.automation.maintenance-drone-kit","item.electric.power-conduit","item.electric.substation-busbar"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":2,"back":-1},"acceptsItemIds":["item.automation.autonomy-protocol","item.automation.production-genome"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.autonomy-protocol","recipe.automation.production-genome"],"assetSetId":"asset.building.automation.control-center","unlockTechnologyId":"technology.automation.research.05-circuit-fabrication","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.memory-wafer","amount":4},{"itemId":"item.automation.actuator-joint","amount":4},{"itemId":"item.automation.sensor-module","amount":2}]}),
  building({"id":"building.automation.automated-depot","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":2,"back":0},{"right":0,"back":1},{"right":1,"back":1},{"right":2,"back":1},{"right":0,"back":2},{"right":1,"back":2},{"right":2,"back":2}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":3},"acceptsItemIds":["item.automation.machine-vision-core","item.automation.robot-chassis","item.automation.sensor-module","item.automation.servo-motor","item.electric.motor-stator","item.electric.power-unit"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":2,"back":-1},"acceptsItemIds":["item.automation.control-cabinet","item.automation.data-trunk"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.control-cabinet","recipe.automation.data-trunk"],"assetSetId":"asset.building.automation.automated-depot","unlockTechnologyId":"technology.automation.build.04-data-trunks","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.memory-wafer","amount":4},{"itemId":"item.automation.actuator-joint","amount":4},{"itemId":"item.automation.control-circuit","amount":4}]}),
  building({"id":"building.automation.autonomy-command","runtimeKind":"tuner","behavior":"process.recipe","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":2,"back":0},{"right":0,"back":1},{"right":1,"back":1},{"right":2,"back":1},{"right":0,"back":2},{"right":1,"back":2},{"right":2,"back":2}],"ports":[{"id":"input.back","kind":"input","side":"back","offset":{"right":0,"back":3},"acceptsItemIds":["item.automation.blueprint-matrix","item.automation.remote-repair-package","item.electric.surge-arrestor"]},{"id":"output.front","kind":"output","side":"front","offset":{"right":2,"back":-1},"acceptsItemIds":["item.automation.unattended-zone-license"]}],"extractionCoverage":null,"supportedRecipeIds":["recipe.automation.unattended-zone-license"],"assetSetId":"asset.building.automation.autonomy-command","unlockTechnologyId":"technology.automation.build.07-unattended-region-engineering","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.control-cabinet","amount":4},{"itemId":"item.automation.data-trunk","amount":4},{"itemId":"item.automation.production-genome","amount":2}]}),
  building({"id":"building.automation.extractor-cobalt-ore","runtimeKind":"extractor","behavior":"extract.resource","footprint":[{"right":0,"back":0}],"ports":[{"id":"output.front","kind":"output","side":"front","offset":{"right":0,"back":-1},"acceptsItemIds":["item.automation.cobalt-ore"]}],"extractionCoverage":{"sourceCells":"footprint","minSources":1,"maxSources":1,"requireSameResourceNodeId":true,"supportedGroupIds":["extraction-group.automation.cobalt-ore"]},"supportedRecipeIds":[],"assetSetId":"asset.building.automation.extractor-cobalt-ore","unlockTechnologyId":"technology.automation.gather.02-gold-selective-mining","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.gold-contact","amount":4},{"itemId":"item.automation.rare-earth-magnet","amount":2}]}),
  building({"id":"building.automation.extractor-lithium-brine","runtimeKind":"extractor","behavior":"extract.resource","footprint":[{"right":0,"back":0},{"right":0,"back":1}],"ports":[{"id":"output.front","kind":"output","side":"front","offset":{"right":0,"back":-1},"acceptsItemIds":["item.automation.lithium-brine"]}],"extractionCoverage":{"sourceCells":"footprint","minSources":2,"maxSources":2,"requireSameResourceNodeId":true,"supportedGroupIds":["extraction-group.automation.lithium-brine"]},"supportedRecipeIds":[],"assetSetId":"asset.building.automation.extractor-lithium-brine","unlockTechnologyId":"technology.automation.gather.03-rare-earth-sorting","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.cobalt-alloy","amount":4},{"itemId":"item.automation.rare-earth-magnet","amount":2}]}),
  building({"id":"building.automation.extractor-optical-crystal","runtimeKind":"extractor","behavior":"extract.resource","footprint":[{"right":0,"back":0},{"right":0,"back":1}],"ports":[{"id":"output.front","kind":"output","side":"front","offset":{"right":0,"back":-1},"acceptsItemIds":["item.automation.optical-crystal"]}],"extractionCoverage":{"sourceCells":"footprint","minSources":2,"maxSources":2,"requireSameResourceNodeId":true,"supportedGroupIds":["extraction-group.automation.optical-crystal"]},"supportedRecipeIds":[],"assetSetId":"asset.building.automation.extractor-optical-crystal","unlockTechnologyId":"technology.automation.gather.04-cobalt-alloying","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.sensor-module","amount":4},{"itemId":"item.automation.cobalt-alloy","amount":4}]}),
  building({"id":"building.automation.extractor-polymer-feedstock","runtimeKind":"extractor","behavior":"extract.resource","footprint":[{"right":0,"back":0},{"right":1,"back":0},{"right":0,"back":1},{"right":1,"back":1}],"ports":[{"id":"output.front","kind":"output","side":"front","offset":{"right":1,"back":-1},"acceptsItemIds":["item.automation.polymer-feedstock"]}],"extractionCoverage":{"sourceCells":"footprint","minSources":4,"maxSources":4,"requireSameResourceNodeId":true,"supportedGroupIds":["extraction-group.automation.polymer-feedstock"]},"supportedRecipeIds":[],"assetSetId":"asset.building.automation.extractor-polymer-feedstock","unlockTechnologyId":"technology.automation.gather.05-lithium-extraction","directional":true,"rotatable":true,"buildCost":[{"itemId":"item.automation.optical-glass","amount":4},{"itemId":"item.automation.actuator-joint","amount":2}]}),
]);

type BuildingInput = {
  readonly id: BuildingDefinition["id"]; readonly runtimeKind: BuildingDefinition["runtimeKind"];
  readonly behavior: BuildingDefinition["behavior"]; readonly footprint: BuildingDefinition["footprint"];
  readonly ports: BuildingDefinition["ports"]; readonly extractionCoverage: BuildingDefinition["extractionCoverage"] | null;
  readonly supportedRecipeIds: readonly string[]; readonly assetSetId: NonNullable<BuildingDefinition["assetSetId"]>;
  readonly unlockTechnologyId: BuildingDefinition["unlockTechnologyId"] | null;
  readonly directional: boolean; readonly rotatable: boolean; readonly buildCost: readonly ItemStackDefinition[];
};

function building(input: BuildingInput): BuildingDefinition {
  return {
    id: input.id, runtimeKind: input.runtimeKind, placeable: true,
    nameKey: `content.${input.id}.name`, loreNameKey: null, descriptionKey: `content.${input.id}.description`,
    footprint: input.footprint,
    ports: input.ports.map((port) => ({
      ...port,
      acceptsItemIds: currentPortItemIds(input, port.kind, port.acceptsItemIds)
    })),
    behavior: input.behavior,
    ...(input.extractionCoverage ? { extractionCoverage: input.extractionCoverage } : {}),
    supportedRecipeIds: input.runtimeKind === "tuner"
      ? AUTOMATION_RECIPES
          .filter(({ processorBuildingIds }) =>
            processorBuildingIds.includes(input.id)
          )
          .map(({ id }) => id)
      : input.supportedRecipeIds.filter(
          (recipeId) => !HELD_AUTOMATION_RECIPE_IDS.has(recipeId)
        ),
    assetSetId: input.assetSetId, unlockId: null,
    ...(input.unlockTechnologyId ? { unlockTechnologyId: input.unlockTechnologyId } : {}),
    directional: input.directional, rotatable: input.rotatable, buildCost: input.buildCost,
    stats: input.runtimeKind === "extractor" ? { outputQueueCapacity: 3 } : {}
  };
}

function currentPortItemIds(
  input: BuildingInput,
  portKind: BuildingDefinition["ports"][number]["kind"],
  declaredItemIds: readonly `item.${string}`[]
): readonly `item.${string}`[] {
  if (input.runtimeKind !== "tuner") {
    return declaredItemIds.filter(
      (itemId) => !HELD_AUTOMATION_ITEM_IDS.has(itemId)
    );
  }
  const itemIds = AUTOMATION_RECIPES
    .filter(({ processorBuildingIds }) =>
      processorBuildingIds.includes(input.id)
    )
    .flatMap((recipe) =>
      (portKind === "input" ? recipe.input : recipe.output).map(
        ({ itemId }) => itemId
      )
    );
  return [...new Set(itemIds)].sort();
}

export const AUTOMATION_ERA_BUILDINGS = AUTOMATION_BUILDINGS;
