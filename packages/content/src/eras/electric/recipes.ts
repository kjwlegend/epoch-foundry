import type { ItemStackDefinition, RecipeDefinition } from "../../content-model";

type StackTuple = readonly [`item.${string}`, number];

export const ELECTRIC_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("recipe.electric.copper-wire", [["item.copper-ore",2]], [["item.electric.copper-wire",2]], 140, ["building.electric.wire-mill"]),
  recipe("recipe.electric.zinc-plate", [["item.electric.zinc-ore",2],["item.electric.nickel-ore",1]], [["item.electric.zinc-plate",2]], 140, ["building.electric.electroplating-bath"]),
  recipe("recipe.electric.nickel-ingot", [["item.electric.nickel-ore",2]], [["item.electric.nickel-ingot",2]], 140, ["building.electric.wafer-furnace"]),
  recipe("recipe.electric.mica-sheet", [["item.electric.mica",2],["item.electric.silver-sand",1]], [["item.electric.mica-sheet",2]], 140, ["building.electric.wafer-furnace"]),
  recipe("recipe.electric.silver-contact", [["item.electric.silver-sand",2]], [["item.electric.silver-contact",2]], 140, ["building.electric.insulation-press"]),
  recipe("recipe.electric.silicon-wafer", [["item.electric.quartz-crystal",2],["item.copper-ore",1]], [["item.electric.silicon-wafer",2]], 140, ["building.electric.insulation-press"]),
  recipe("recipe.electric.copper-coil", [["item.electric.copper-wire",2],["item.electric.zinc-plate",1]], [["item.electric.copper-coil",1]], 160, ["building.electric.coil-winder"]),
  recipe("recipe.electric.capacitor-cell", [["item.electric.zinc-plate",2],["item.electric.nickel-ingot",1]], [["item.electric.capacitor-cell",1]], 160, ["building.electric.coil-winder"]),
  recipe("recipe.electric.resistor-pack", [["item.electric.nickel-ingot",2],["item.electric.mica-sheet",1]], [["item.electric.resistor-pack",1]], 160, ["building.electric.power-assembler"]),
  recipe("recipe.electric.insulated-cable", [["item.electric.mica-sheet",2],["item.electric.silver-contact",1]], [["item.electric.insulated-cable",1]], 160, ["building.electric.power-assembler"]),
  recipe("recipe.electric.relay-core", [["item.electric.silver-contact",2],["item.electric.silicon-wafer",1]], [["item.electric.relay-core",1]], 160, ["building.electric.switchgear-shop"]),
  recipe("recipe.electric.rectifier-plate", [["item.electric.silicon-wafer",2],["item.electric.copper-wire",1]], [["item.electric.rectifier-plate",1]], 160, ["building.electric.switchgear-shop"]),
  recipe("recipe.electric.power-unit", [["item.electric.copper-coil",1],["item.electric.nickel-ingot",2]], [["item.electric.power-unit",1]], 180, ["building.electric.coil-winder"]),
  recipe("recipe.electric.motor-stator", [["item.electric.capacitor-cell",1],["item.electric.mica-sheet",2]], [["item.electric.motor-stator",1]], 180, ["building.electric.coil-winder"]),
  recipe("recipe.electric.transformer-core", [["item.electric.resistor-pack",1],["item.electric.silver-contact",2]], [["item.electric.transformer-core",1]], 180, ["building.electric.power-assembler"]),
  recipe("recipe.electric.switchgear-module", [["item.electric.insulated-cable",1],["item.electric.silicon-wafer",2]], [["item.electric.switchgear-module",1]], 180, ["building.electric.power-assembler"]),
  recipe("recipe.electric.sensor-probe", [["item.electric.relay-core",1],["item.electric.copper-wire",2]], [["item.electric.sensor-probe",1]], 180, ["building.electric.switchgear-shop"]),
  recipe("recipe.electric.grid-meter", [["item.electric.rectifier-plate",1],["item.electric.zinc-plate",2]], [["item.electric.grid-meter",1]], 180, ["building.electric.switchgear-shop"]),
  recipe("recipe.electric.power-conduit", [["item.electric.power-unit",2],["item.electric.capacitor-cell",2],["item.steam.steam-engine-core",1]], [["item.electric.power-conduit",1]], 200, ["building.electric.battery-station"]),
  recipe("recipe.electric.battery-rack", [["item.electric.motor-stator",2],["item.electric.resistor-pack",2],["item.steam.heat-exchanger",1]], [["item.electric.battery-rack",1]], 200, ["building.electric.battery-station"]),
  recipe("recipe.electric.substation-busbar", [["item.electric.transformer-core",2],["item.electric.insulated-cable",2],["item.steam.turbine-blade",1]], [["item.electric.substation-busbar",1]], 200, ["building.electric.battery-station"]),
  recipe("recipe.electric.circuit-textbook", [["item.electric.power-conduit",1],["item.electric.motor-stator",1],["item.steam.boiler-module",1]], [["item.electric.circuit-textbook",1]], 220, ["building.electric.electrical-lab"]),
  recipe("recipe.electric.city-signal-beacon", [["item.electric.substation-busbar",1],["item.electric.switchgear-module",1],["item.steam.batch-drum",1]], [["item.electric.city-signal-beacon",1]], 220, ["building.electric.electrical-lab"]),
  recipe("recipe.electric.electrification-charter", [["item.electric.power-conduit",1],["item.electric.substation-busbar",1],["item.electric.circuit-textbook",1]], [["item.electric.electrification-charter",1]], 220, ["building.electric.electrification-hall"]),
]);

function recipe(
  id: RecipeDefinition["id"],
  input: readonly StackTuple[],
  output: readonly StackTuple[],
  durationTicks: number,
  processorBuildingIds: readonly RecipeDefinition["processorBuildingIds"][number][]
): RecipeDefinition {
  return {
    id,
    nameKey: `content.${id}.name`,
    input: stacks(input),
    output: stacks(output),
    durationTicks,
    processorBuildingIds
  };
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

export const ELECTRIC_ERA_RECIPES = ELECTRIC_RECIPES;
