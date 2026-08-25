import type { ItemStackDefinition, RecipeDefinition } from "../../content-model";

type StackTuple = readonly [`item.${string}`, number];

export const STEAM_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("recipe.steam.coke", [["item.coal",2]], [["item.steam.coke",2]], 120, ["building.steam.coking-oven"]),
  recipe("recipe.steam.carbon-fuel", [["item.steam.tar-sand",2],["item.steam.graphite",1]], [["item.steam.carbon-fuel",2]], 120, ["building.steam.enzyme-vat"]),
  recipe("recipe.steam.enzyme-catalyst", [["item.wood",2],["item.steam.hot-spring-brine",1]], [["item.steam.enzyme-catalyst",2]], 120, ["building.steam.catalytic-carbonizer"]),
  recipe("recipe.steam.bio-carbon", [["item.wood",2],["item.steam.enzyme-catalyst",1]], [["item.steam.bio-carbon",2]], 120, ["building.steam.catalytic-carbonizer"]),
  recipe("recipe.steam.steam-oil", [["item.steam.hot-spring-brine",2]], [["item.steam.steam-oil",2]], 120, ["building.steam.refractory-kiln"]),
  recipe("recipe.steam.refractory-brick", [["item.steam.iron-rich-clay",2],["item.coal",1]], [["item.steam.refractory-brick",2]], 120, ["building.steam.refractory-kiln"]),
  recipe("recipe.steam.pressure-vessel", [["item.steam.coke",2],["item.steam.carbon-fuel",1]], [["item.steam.pressure-vessel",1]], 140, ["building.steam.heavy-press"]),
  recipe("recipe.steam.boiler-tube", [["item.steam.carbon-fuel",2],["item.steam.enzyme-catalyst",1]], [["item.steam.boiler-tube",1]], 140, ["building.steam.heavy-press"]),
  recipe("recipe.steam.piston-ring", [["item.steam.enzyme-catalyst",2],["item.steam.bio-carbon",1]], [["item.steam.piston-ring",1]], 140, ["building.steam.boiler-works"]),
  recipe("recipe.steam.steam-valve", [["item.steam.bio-carbon",2],["item.steam.steam-oil",1]], [["item.steam.steam-valve",1]], 140, ["building.steam.boiler-works"]),
  recipe("recipe.steam.thermal-bearing", [["item.steam.steam-oil",2],["item.steam.refractory-brick",1]], [["item.steam.thermal-bearing",1]], 140, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.insulation-felt", [["item.steam.refractory-brick",2],["item.steam.coke",1]], [["item.steam.insulation-felt",1]], 140, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.steam-engine-core", [["item.steam.pressure-vessel",1],["item.steam.enzyme-catalyst",2]], [["item.steam.steam-engine-core",1]], 160, ["building.steam.heavy-press"]),
  recipe("recipe.steam.heat-exchanger", [["item.steam.boiler-tube",1],["item.steam.bio-carbon",2]], [["item.steam.heat-exchanger",1]], 160, ["building.steam.heavy-press"]),
  recipe("recipe.steam.turbine-blade", [["item.steam.piston-ring",1],["item.steam.steam-oil",2]], [["item.steam.turbine-blade",1]], 160, ["building.steam.boiler-works"]),
  recipe("recipe.steam.pump-governor", [["item.steam.steam-valve",1],["item.steam.refractory-brick",2]], [["item.steam.pump-governor",1]], 160, ["building.steam.boiler-works"]),
  recipe("recipe.steam.pressure-gauge", [["item.steam.thermal-bearing",1],["item.steam.coke",2]], [["item.steam.pressure-gauge",1]], 160, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.catalytic-bed", [["item.steam.insulation-felt",1],["item.steam.carbon-fuel",2]], [["item.steam.catalytic-bed",1]], 160, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.boiler-module", [["item.steam.steam-engine-core",2],["item.steam.boiler-tube",2],["item.frontier.pump-core",1]], [["item.steam.boiler-module",1]], 180, ["building.steam.heavy-press"]),
  recipe("recipe.steam.rail-coupler", [["item.steam.heat-exchanger",2],["item.steam.piston-ring",2],["item.frontier.gear-train",1]], [["item.steam.rail-coupler",1]], 180, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.batch-drum", [["item.steam.turbine-blade",2],["item.steam.steam-valve",2],["item.frontier.pressure-seal",1]], [["item.steam.batch-drum",1]], 180, ["building.steam.boiler-works"]),
  recipe("recipe.steam.steam-process-manual", [["item.steam.boiler-module",1],["item.steam.heat-exchanger",1],["item.frontier.settlement-beam",1]], [["item.steam.steam-process-manual",1]], 200, ["building.steam.thermal-institute"]),
  recipe("recipe.steam.alternate-coke", [["item.steam.hot-spring-brine",2],["item.steam.iron-rich-clay",1]], [["item.steam.coke",1]], 200, ["building.steam.refractory-kiln"]),
  recipe("recipe.steam.alternate-pressure-vessel", [["item.steam.steam-oil",2],["item.steam.refractory-brick",1]], [["item.steam.pressure-vessel",1]], 200, ["building.steam.turbine-shop"]),
  recipe("recipe.steam.alternate-steam-engine-core", [["item.steam.thermal-bearing",1],["item.steam.insulation-felt",1]], [["item.steam.steam-engine-core",1]], 200, ["building.steam.turbine-shop"]),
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

export const STEAM_ERA_RECIPES = STEAM_RECIPES;
