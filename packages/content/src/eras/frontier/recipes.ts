import type {
  ItemStackDefinition,
  RecipeDefinition
} from "../../content-model";

type StackTuple = readonly [`item.${string}`, number];

export const FRONTIER_RECIPES: readonly RecipeDefinition[] = Object.freeze([
  recipe("iron-plate", [["item.iron-ore", 2]], [["item.frontier.iron-plate", 1]], 80, "ore-smelter"),
  recipe("quicklime", [["item.frontier.limestone", 2]], [["item.frontier.quicklime", 1]], 80, "lime-kiln"),
  recipe("glass-blank", [["item.frontier.quartz-sand", 2], ["item.frontier.quicklime", 1]], [["item.frontier.glass-blank", 1]], 100, "glassworks"),
  recipe("sulfur-compound", [["item.frontier.sulfur-clay", 2], ["item.frontier.quicklime", 1]], [["item.frontier.sulfur-compound", 1]], 100, "lime-kiln"),
  recipe("hardwood-plank", [["item.frontier.hardwood", 2]], [["item.frontier.hardwood-plank", 1]], 60, "frame-assembler"),
  recipe("woven-mineral-cloth", [["item.frontier.mineral-fiber", 2], ["item.fireseed.moss-gel", 1]], [["item.frontier.woven-mineral-cloth", 1]], 100, "fiber-loom"),
  recipe("structural-frame", [["item.frontier.iron-plate", 2], ["item.wood-plank", 2]], [["item.frontier.structural-frame", 1]], 120, "frame-assembler"),
  recipe("mechanical-part", [["item.frontier.iron-plate", 2], ["item.fireseed.flint", 1]], [["item.frontier.mechanical-part", 1]], 100, "mechanical-workshop"),
  recipe("glass-tube", [["item.frontier.glass-blank", 2]], [["item.frontier.glass-tube", 1]], 80, "glassworks"),
  recipe("bearing-set", [["item.frontier.iron-plate", 2], ["item.fireseed.moss-gel", 1]], [["item.frontier.bearing-set", 1]], 120, "mechanical-workshop"),
  recipe("fastener-set", [["item.frontier.iron-plate", 1], ["item.fireseed.flint", 1]], [["item.frontier.fastener-set", 2]], 80, "mechanical-workshop"),
  recipe("reinforced-panel", [["item.frontier.structural-frame", 1], ["item.frontier.woven-mineral-cloth", 1], ["item.frontier.quicklime", 1]], [["item.frontier.reinforced-panel", 1]], 140, "frame-assembler"),
  recipe("pump-core", [["item.frontier.mechanical-part", 1], ["item.frontier.glass-tube", 1], ["item.frontier.sulfur-compound", 1]], [["item.frontier.pump-core", 1]], 140, "mechanical-workshop"),
  recipe("gear-train", [["item.frontier.mechanical-part", 2], ["item.frontier.bearing-set", 1]], [["item.frontier.gear-train", 1]], 140, "mechanical-workshop"),
  recipe("pressure-seal", [["item.frontier.sulfur-compound", 1], ["item.frontier.woven-mineral-cloth", 1]], [["item.frontier.pressure-seal", 1]], 100, "fiber-loom"),
  recipe("survey-lens", [["item.frontier.glass-tube", 1], ["item.frontier.iron-plate", 1]], [["item.frontier.survey-lens", 1]], 120, "precision-bench"),
  recipe("buffer-cassette", [["item.frontier.reinforced-panel", 1], ["item.frontier.fastener-set", 1]], [["item.frontier.buffer-cassette", 1]], 120, "precision-bench"),
  recipe("outpost-service-kit", [["item.frontier.buffer-cassette", 1], ["item.frontier.mechanical-part", 1], ["item.frontier.woven-mineral-cloth", 1]], [["item.frontier.outpost-service-kit", 1]], 160, "precision-bench"),
  recipe("settlement-beam", [["item.frontier.structural-frame", 1], ["item.frontier.hardwood-plank", 2]], [["item.frontier.settlement-beam", 1]], 140, "frame-assembler"),
  recipe("service-conduit", [["item.frontier.iron-plate", 1], ["item.frontier.glass-tube", 1], ["item.frontier.pressure-seal", 1]], [["item.frontier.service-conduit", 1]], 140, "precision-bench"),
  recipe("water-tank", [["item.frontier.reinforced-panel", 2], ["item.frontier.pressure-seal", 1], ["item.frontier.pump-core", 1]], [["item.frontier.water-tank", 1]], 180, "mechanical-workshop"),
  recipe("roadbed-slab", [["item.frontier.quicklime", 2], ["item.fireseed.river-clay", 2], ["item.fireseed.flint", 1]], [["item.frontier.roadbed-slab", 1]], 140, "roadworks-yard"),
  recipe("repair-crate", [["item.frontier.fastener-set", 1], ["item.frontier.mechanical-part", 1], ["item.frontier.hardwood-plank", 1]], [["item.frontier.repair-crate", 1]], 140, "precision-bench"),
  recipe("frontier-charter", [["item.frontier.land-survey-map", 1], ["item.frontier.workshop-permit", 1], ["item.frontier.outpost-service-kit", 1]], [["item.frontier.frontier-charter", 1]], 200, "frontier-laboratory"),
  recipe("land-survey-map", [["item.frontier.survey-lens", 1], ["item.frontier.hardwood-plank", 2]], [["item.frontier.land-survey-map", 1]], 140, "frontier-laboratory"),
  recipe("workshop-permit", [["item.frontier.land-survey-map", 1], ["item.frontier.structural-frame", 1], ["item.frontier.mechanical-part", 1]], [["item.frontier.workshop-permit", 1]], 160, "frontier-laboratory"),
  recipe("field-medicine-kit", [["item.frontier.woven-mineral-cloth", 1], ["item.fireseed.moss-gel", 2], ["item.fireseed.salt-crystal", 1]], [["item.frontier.field-medicine-kit", 1]], 140, "precision-bench"),
  recipe("settlement-archive", [["item.frontier.frontier-charter", 1], ["item.frontier.service-conduit", 1], ["item.frontier.settlement-beam", 1]], [["item.frontier.settlement-archive", 1]], 220, "frontier-laboratory")
]);

function recipe(
  slug: string,
  input: readonly StackTuple[],
  output: readonly StackTuple[],
  durationTicks: number,
  processorSlug: string
): RecipeDefinition {
  return {
    id: `recipe.frontier.${slug}`,
    nameKey: `content.recipe.frontier.${slug}.name`,
    input: stacks(input),
    output: stacks(output),
    durationTicks,
    processorBuildingIds: [`building.frontier.${processorSlug}`]
  };
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

export const FRONTIER_ERA_RECIPES = FRONTIER_RECIPES;
