import type { ItemStackDefinition, RecipeDefinition } from "../../content-model";

type StackTuple = readonly [ItemStackDefinition["itemId"], number];

export const PLANETARY_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("recipe.planetary.bio-resin", [["item.planetary.algae-biomass", 2]], [["item.planetary.bio-resin", 2]], 180, "building.planetary.bioreactor"),
  recipe("recipe.planetary.composite-fiber", [["item.planetary.basalt-fiber", 2], ["item.planetary.titanium-sand", 1]], [["item.planetary.composite-fiber", 2]], 180, "building.planetary.titanium-smelter"),
  recipe("recipe.planetary.titanium-plate", [["item.planetary.titanium-sand", 2]], [["item.planetary.titanium-plate", 2]], 180, "building.planetary.water-purifier"),
  recipe("recipe.planetary.ammonia", [["item.planetary.atmospheric-nitrogen", 2], ["item.planetary.saline-water", 1]], [["item.planetary.ammonia", 2]], 180, "building.planetary.water-purifier"),
  recipe("recipe.planetary.purified-water", [["item.planetary.saline-water", 2]], [["item.planetary.purified-water", 2]], 180, "building.planetary.nutrient-cultivator"),
  recipe("recipe.planetary.nutrient-gel", [["item.planetary.microbial-culture", 2], ["item.planetary.algae-biomass", 1]], [["item.planetary.nutrient-gel", 2]], 180, "building.planetary.nutrient-cultivator"),
  recipe("recipe.planetary.composite-panel", [["item.planetary.bio-resin", 2], ["item.planetary.composite-fiber", 1]], [["item.planetary.composite-panel", 1]], 200, "building.planetary.composite-press"),
  recipe("recipe.planetary.habitat-seal", [["item.planetary.composite-fiber", 2], ["item.planetary.titanium-plate", 1]], [["item.planetary.habitat-seal", 1]], 200, "building.planetary.composite-press"),
  recipe("recipe.planetary.life-support-membrane", [["item.planetary.titanium-plate", 2], ["item.planetary.ammonia", 1]], [["item.planetary.life-support-membrane", 1]], 200, "building.planetary.life-support-assembler"),
  recipe("recipe.planetary.orbital-ceramic", [["item.planetary.ammonia", 2], ["item.planetary.purified-water", 1]], [["item.planetary.orbital-ceramic", 1]], 200, "building.planetary.life-support-assembler"),
  recipe("recipe.planetary.radiation-laminate", [["item.planetary.purified-water", 2], ["item.planetary.nutrient-gel", 1]], [["item.planetary.radiation-laminate", 1]], 200, "building.planetary.orbital-fabricator"),
  recipe("recipe.planetary.cryogenic-pipe", [["item.planetary.nutrient-gel", 2], ["item.planetary.bio-resin", 1]], [["item.planetary.cryogenic-pipe", 1]], 200, "building.planetary.orbital-fabricator"),
  recipe("recipe.planetary.ecological-substrate", [["item.planetary.algae-biomass", 2], ["item.steam.enzyme-catalyst", 1], ["item.planetary.bio-resin", 1]], [["item.planetary.ecological-substrate", 1]], 220, "building.planetary.composite-press"),
  recipe("recipe.planetary.life-support-medium", [["item.planetary.ecological-substrate", 2], ["item.planetary.purified-water", 1], ["item.steam.enzyme-catalyst", 1]], [["item.planetary.life-support-medium", 1]], 220, "building.planetary.composite-press"),
  recipe("recipe.planetary.carbon-scrubber", [["item.planetary.life-support-membrane", 1], ["item.planetary.purified-water", 2]], [["item.planetary.carbon-scrubber", 1]], 220, "building.planetary.life-support-assembler"),
  recipe("recipe.planetary.water-recycler-core", [["item.planetary.orbital-ceramic", 1], ["item.planetary.nutrient-gel", 2]], [["item.planetary.water-recycler-core", 1]], 220, "building.planetary.life-support-assembler"),
  recipe("recipe.planetary.climate-regulator", [["item.planetary.radiation-laminate", 1], ["item.planetary.bio-resin", 2]], [["item.planetary.climate-regulator", 1]], 220, "building.planetary.orbital-fabricator"),
  recipe("recipe.planetary.orbital-component", [["item.planetary.cryogenic-pipe", 1], ["item.planetary.composite-fiber", 2]], [["item.planetary.orbital-component", 1]], 220, "building.planetary.orbital-fabricator"),
  recipe("recipe.planetary.biosphere-seed-bank", [["item.planetary.ecological-substrate", 2], ["item.planetary.life-support-medium", 1], ["item.automation.control-cabinet", 1]], [["item.planetary.biosphere-seed-bank", 1]], 260, "building.planetary.ecological-institute"),
  recipe("recipe.planetary.planetary-census-core", [["item.planetary.orbital-component", 1], ["item.planetary.water-recycler-core", 1], ["item.automation.data-trunk", 1]], [["item.planetary.planetary-census-core", 1]], 260, "building.planetary.ecological-institute"),
  recipe("recipe.planetary.continuity-charter", [["item.planetary.biosphere-seed-bank", 1], ["item.planetary.planetary-census-core", 1], ["item.planetary.orbital-component", 1]], [["item.planetary.continuity-charter", 1]], 260, "building.planetary.orbital-yard"),
  recipe("recipe.planetary.alternate-bio-resin", [["item.planetary.saline-water", 2], ["item.planetary.microbial-culture", 1]], [["item.planetary.bio-resin", 1]], 260, "building.planetary.nutrient-cultivator"),
  recipe("recipe.planetary.alternate-composite-panel", [["item.planetary.purified-water", 2], ["item.planetary.nutrient-gel", 1]], [["item.planetary.composite-panel", 1]], 260, "building.planetary.orbital-fabricator"),
  recipe("recipe.planetary.alternate-ecological-substrate", [["item.planetary.radiation-laminate", 1], ["item.planetary.cryogenic-pipe", 1]], [["item.planetary.ecological-substrate", 1]], 260, "building.planetary.orbital-fabricator")
]);

function recipe(
  id: RecipeDefinition["id"],
  input: readonly StackTuple[],
  output: readonly StackTuple[],
  durationTicks: number,
  processorBuildingId: RecipeDefinition["processorBuildingIds"][number]
): RecipeDefinition {
  return {
    id,
    nameKey: `content.${id}.name`,
    input: stacks(input),
    output: stacks(output),
    durationTicks,
    processorBuildingIds: [processorBuildingId]
  };
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

export const PLANETARY_ERA_RECIPES = PLANETARY_RECIPES;
