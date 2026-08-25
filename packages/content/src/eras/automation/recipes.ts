import type { ItemStackDefinition, RecipeDefinition } from "../../content-model";

type StackTuple = readonly [`item.${string}`, number];

export const AUTOMATION_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("recipe.automation.gold-contact", [["item.gold-ore",2]], [["item.automation.gold-contact",2]], 160, ["building.automation.precision-refiner"]),
  recipe("recipe.automation.rare-earth-magnet", [["item.automation.rare-earth-ore",2],["item.automation.cobalt-ore",1]], [["item.automation.rare-earth-magnet",2]], 160, ["building.automation.magnet-sinterer"]),
  recipe("recipe.automation.cobalt-alloy", [["item.automation.cobalt-ore",2]], [["item.automation.cobalt-alloy",2]], 160, ["building.automation.cell-plant"]),
  recipe("recipe.automation.lithium-cell", [["item.automation.lithium-brine",2],["item.automation.optical-crystal",1]], [["item.automation.lithium-cell",2]], 160, ["building.automation.cell-plant"]),
  recipe("recipe.automation.optical-glass", [["item.automation.optical-crystal",2]], [["item.automation.optical-glass",2]], 160, ["building.automation.polymer-reactor"]),
  recipe("recipe.automation.polymer-resin", [["item.automation.polymer-feedstock",2],["item.gold-ore",1]], [["item.automation.polymer-resin",2]], 160, ["building.automation.polymer-reactor"]),
  recipe("recipe.automation.control-circuit", [["item.automation.gold-contact",2],["item.automation.rare-earth-magnet",1]], [["item.automation.control-circuit",1]], 180, ["building.automation.circuit-assembler"]),
  recipe("recipe.automation.sensor-module", [["item.automation.rare-earth-magnet",2],["item.automation.cobalt-alloy",1]], [["item.automation.sensor-module",1]], 180, ["building.automation.circuit-assembler"]),
  recipe("recipe.automation.servo-motor", [["item.automation.cobalt-alloy",2],["item.automation.lithium-cell",1]], [["item.automation.servo-motor",1]], 180, ["building.automation.mechatronics-bay"]),
  recipe("recipe.automation.logic-array", [["item.automation.lithium-cell",2],["item.automation.optical-glass",1]], [["item.automation.logic-array",1]], 180, ["building.automation.mechatronics-bay"]),
  recipe("recipe.automation.memory-wafer", [["item.automation.optical-glass",2],["item.automation.polymer-resin",1]], [["item.automation.memory-wafer",1]], 180, ["building.automation.knowledge-compiler"]),
  recipe("recipe.automation.actuator-joint", [["item.automation.polymer-resin",2],["item.automation.gold-contact",1]], [["item.automation.actuator-joint",1]], 180, ["building.automation.knowledge-compiler"]),
  recipe("recipe.automation.robot-chassis", [["item.automation.control-circuit",1],["item.automation.cobalt-alloy",2]], [["item.automation.robot-chassis",1]], 200, ["building.automation.circuit-assembler"]),
  recipe("recipe.automation.machine-vision-core", [["item.automation.sensor-module",1],["item.automation.lithium-cell",2]], [["item.automation.machine-vision-core",1]], 200, ["building.automation.circuit-assembler"]),
  recipe("recipe.automation.knowledge-carrier", [["item.automation.memory-wafer",1],["item.automation.gold-contact",2]], [["item.automation.knowledge-carrier",1]], 200, ["building.automation.knowledge-compiler"]),
  recipe("recipe.automation.control-cabinet", [["item.automation.robot-chassis",2],["item.automation.sensor-module",2],["item.electric.power-unit",1]], [["item.automation.control-cabinet",1]], 220, ["building.automation.automated-depot"]),
  recipe("recipe.automation.data-trunk", [["item.automation.machine-vision-core",2],["item.automation.servo-motor",2],["item.electric.motor-stator",1]], [["item.automation.data-trunk",1]], 220, ["building.automation.automated-depot"]),
  recipe("recipe.automation.autonomy-protocol", [["item.automation.control-cabinet",1],["item.automation.machine-vision-core",1],["item.electric.power-conduit",1]], [["item.automation.autonomy-protocol",1]], 240, ["building.automation.control-center"]),
  recipe("recipe.automation.production-genome", [["item.automation.logic-array",2],["item.automation.machine-vision-core",1],["item.electric.substation-busbar",1]], [["item.automation.production-genome",1]], 240, ["building.automation.control-center"]),
  recipe("recipe.automation.unattended-zone-license", [["item.automation.production-genome",1],["item.automation.control-cabinet",1],["item.automation.knowledge-carrier",1]], [["item.automation.unattended-zone-license",1]], 240, ["building.automation.autonomy-command"]),
  recipe("recipe.automation.alternate-gold-contact", [["item.automation.optical-crystal",2],["item.automation.polymer-feedstock",1]], [["item.automation.gold-contact",1]], 240, ["building.automation.polymer-reactor"]),
  recipe("recipe.automation.alternate-control-circuit", [["item.automation.optical-glass",2],["item.automation.polymer-resin",1]], [["item.automation.control-circuit",1]], 240, ["building.automation.knowledge-compiler"]),
  recipe("recipe.automation.alternate-robot-chassis", [["item.automation.memory-wafer",1],["item.automation.actuator-joint",1]], [["item.automation.robot-chassis",1]], 240, ["building.automation.knowledge-compiler"]),
]);

function recipe(
  id: RecipeDefinition["id"],
  input: readonly StackTuple[],
  output: readonly StackTuple[],
  durationTicks: number,
  processorBuildingIds: readonly RecipeDefinition["processorBuildingIds"][number][]
): RecipeDefinition {
  return { id, nameKey: `content.${id}.name`, input: stacks(input), output: stacks(output), durationTicks, processorBuildingIds };
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

export const AUTOMATION_ERA_RECIPES = AUTOMATION_RECIPES;
