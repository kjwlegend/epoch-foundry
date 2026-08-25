import type { ItemStackDefinition, RecipeDefinition } from "../../content-model";

type StackTuple = readonly [ItemStackDefinition["itemId"], number];

export const STARSEED_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("recipe.starseed.superconductor-strand", [["item.starseed.regolith-simulant", 2]], ["item.starseed.superconductor-strand", 2], 200, "building.starseed.superconductor-foundry"),
  recipe("recipe.starseed.stellar-alloy", [["item.starseed.helium-3", 2], ["item.starseed.superconductive-ore", 1]], ["item.starseed.stellar-alloy", 2], 200, "building.starseed.superconductor-foundry"),
  recipe("recipe.starseed.fusion-fuel-pellet", [["item.starseed.superconductive-ore", 2]], ["item.starseed.fusion-fuel-pellet", 2], 200, "building.starseed.fusion-pellet-plant"),
  recipe("recipe.starseed.cryogenic-gel", [["item.starseed.stellar-ice", 2], ["item.starseed.vacuum-ceramic-dust", 1]], ["item.starseed.cryogenic-gel", 2], 200, "building.starseed.fusion-pellet-plant"),
  recipe("recipe.starseed.vacuum-ceramic", [["item.starseed.vacuum-ceramic-dust", 2]], ["item.starseed.vacuum-ceramic", 2], 200, "building.starseed.vacuum-ceramic-furnace"),
  recipe("recipe.starseed.genomic-substrate", [["item.starseed.archive-culture", 2], ["item.starseed.regolith-simulant", 1]], ["item.starseed.genomic-substrate", 2], 200, "building.starseed.genomic-weaver"),
  recipe("recipe.starseed.hull-lattice", [["item.starseed.superconductor-strand", 2], ["item.starseed.stellar-alloy", 1]], ["item.starseed.hull-lattice", 1], 220, "building.starseed.ark-module-dock"),
  recipe("recipe.starseed.field-coil", [["item.starseed.stellar-alloy", 2], ["item.starseed.fusion-fuel-pellet", 1]], ["item.starseed.field-coil", 1], 220, "building.starseed.ark-module-dock"),
  recipe("recipe.starseed.navigation-crystal", [["item.starseed.fusion-fuel-pellet", 2], ["item.starseed.cryogenic-gel", 1]], ["item.starseed.navigation-crystal", 1], 220, "building.starseed.propulsion-assembly"),
  recipe("recipe.starseed.life-support-matrix", [["item.starseed.cryogenic-gel", 2], ["item.starseed.vacuum-ceramic", 1]], ["item.starseed.life-support-matrix", 1], 220, "building.starseed.propulsion-assembly"),
  recipe("recipe.starseed.archive-wafer", [["item.starseed.vacuum-ceramic", 2], ["item.starseed.genomic-substrate", 1]], ["item.starseed.archive-wafer", 1], 220, "building.starseed.archive-synthesizer"),
  recipe("recipe.starseed.radiation-shield", [["item.starseed.genomic-substrate", 2], ["item.starseed.superconductor-strand", 1]], ["item.starseed.radiation-shield", 1], 220, "building.starseed.archive-synthesizer"),
  recipe("recipe.starseed.ark-hull-section", [["item.starseed.hull-lattice", 1], ["item.starseed.fusion-fuel-pellet", 2]], ["item.starseed.ark-hull-section", 1], 240, "building.starseed.ark-module-dock"),
  recipe("recipe.starseed.ark-propulsion-core", [["item.starseed.field-coil", 1], ["item.starseed.cryogenic-gel", 2]], ["item.starseed.ark-propulsion-core", 1], 240, "building.starseed.ark-module-dock"),
  recipe("recipe.starseed.ark-navigation-core", [["item.starseed.navigation-crystal", 1], ["item.starseed.vacuum-ceramic", 2]], ["item.starseed.ark-navigation-core", 1], 240, "building.starseed.propulsion-assembly"),
  recipe("recipe.starseed.ark-biosphere-capsule", [["item.starseed.life-support-matrix", 1], ["item.starseed.genomic-substrate", 2]], ["item.starseed.ark-biosphere-capsule", 1], 240, "building.starseed.propulsion-assembly"),
  recipe("recipe.starseed.civilization-archive", [["item.automation.knowledge-carrier", 3], ["item.starseed.archive-wafer", 2], ["item.planetary.biosphere-seed-bank", 1]], ["item.starseed.civilization-archive", 1], 240, "building.starseed.archive-synthesizer"),
  recipe("recipe.starseed.launch-guidance-unit", [["item.starseed.radiation-shield", 1], ["item.starseed.stellar-alloy", 2]], ["item.starseed.launch-guidance-unit", 1], 240, "building.starseed.archive-synthesizer"),
  recipe("recipe.starseed.ark-keel-module", [["item.starseed.ark-hull-section", 2], ["item.starseed.field-coil", 2], ["item.planetary.ecological-substrate", 1]], ["item.starseed.ark-keel-module", 1], 260, "building.starseed.launch-manifold"),
  recipe("recipe.starseed.habitat-ring-segment", [["item.starseed.ark-propulsion-core", 2], ["item.starseed.navigation-crystal", 2], ["item.planetary.life-support-medium", 1]], ["item.starseed.habitat-ring-segment", 1], 260, "building.starseed.launch-manifold"),
  recipe("recipe.starseed.engine-cluster", [["item.starseed.ark-navigation-core", 2], ["item.starseed.life-support-matrix", 2], ["item.planetary.carbon-scrubber", 1]], ["item.starseed.engine-cluster", 1], 260, "building.starseed.launch-manifold"),
  recipe("recipe.starseed.starseed-charter", [["item.starseed.ark-keel-module", 1], ["item.starseed.ark-propulsion-core", 1], ["item.planetary.continuity-charter", 1]], ["item.starseed.starseed-charter", 1], 280, "building.starseed.navigation-observatory"),
  recipe("recipe.starseed.destination-atlas", [["item.starseed.engine-cluster", 1], ["item.starseed.ark-biosphere-capsule", 1], ["item.planetary.planetary-census-core", 1]], ["item.starseed.destination-atlas", 1], 280, "building.starseed.navigation-observatory"),
  recipe("recipe.starseed.alternate-superconductor-strand", [["item.starseed.vacuum-ceramic-dust", 2], ["item.starseed.archive-culture", 1]], ["item.starseed.superconductor-strand", 1], 280, "building.starseed.genomic-weaver"),
  recipe("recipe.starseed.alternate-hull-lattice", [["item.starseed.vacuum-ceramic", 2], ["item.starseed.genomic-substrate", 1]], ["item.starseed.hull-lattice", 1], 280, "building.starseed.archive-synthesizer"),
  recipe("recipe.starseed.alternate-ark-hull-section", [["item.starseed.archive-wafer", 1], ["item.starseed.radiation-shield", 1]], ["item.starseed.ark-hull-section", 1], 280, "building.starseed.archive-synthesizer")
]);

function recipe(
  id: string,
  input: readonly StackTuple[],
  output: StackTuple,
  durationTicks: number,
  processorBuildingId: RecipeDefinition["processorBuildingIds"][number]
): RecipeDefinition {
  return {
    id,
    nameKey: `content.${id}.name`,
    input: stacks(input),
    output: stacks([output]),
    durationTicks,
    processorBuildingIds: [processorBuildingId]
  };
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

export const STARSEED_ERA_RECIPES = STARSEED_RECIPES;
