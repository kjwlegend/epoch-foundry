import type {
  BuildingDefinition,
  ItemStackDefinition
} from "../../content-model";
import { STARSEED_RECIPES } from "./recipes";

type StackTuple = readonly [ItemStackDefinition["itemId"], number];

const STARSEED_BUILDING_ASSET_SET_IDS = Object.freeze({
  "building.starseed.regolith-harvester": "asset.building.starseed.regolith-harvester",
  "building.starseed.superconductor-foundry": "asset.building.starseed.superconductor-foundry",
  "building.starseed.fusion-pellet-plant": "asset.building.starseed.fusion-pellet-plant",
  "building.starseed.vacuum-ceramic-furnace": "asset.building.starseed.vacuum-ceramic-furnace",
  "building.starseed.genomic-weaver": "asset.building.starseed.genomic-weaver",
  "building.starseed.ark-module-dock": "asset.building.starseed.ark-module-dock",
  "building.starseed.propulsion-assembly": "asset.building.starseed.propulsion-assembly",
  "building.starseed.archive-synthesizer": "asset.building.starseed.archive-synthesizer",
  "building.starseed.navigation-observatory": "asset.building.starseed.navigation-observatory",
  "building.starseed.launch-manifold": "asset.building.starseed.launch-manifold",
  "building.starseed.extractor-superconductive-ore": "asset.building.starseed.extractor-superconductive-ore",
  "building.starseed.extractor-stellar-ice": "asset.building.starseed.extractor-stellar-ice",
  "building.starseed.extractor-vacuum-ceramic-dust": "asset.building.starseed.extractor-vacuum-ceramic-dust",
  "building.starseed.extractor-archive-culture": "asset.building.starseed.extractor-archive-culture"
} as const);

type StarseedBuildingId = keyof typeof STARSEED_BUILDING_ASSET_SET_IDS;

export const STARSEED_BUILDINGS: readonly BuildingDefinition[] = Object.freeze([
  extractor("building.starseed.regolith-harvester", 1, 1, ["extraction-group.starseed.regolith-simulant", "extraction-group.starseed.helium-3"], ["item.starseed.regolith-simulant", "item.starseed.helium-3"], "technology.starseed.gather.01-regolith-harvesting", [["item.planetary.composite-panel", 2], ["item.planetary.habitat-seal", 2]]),
  processor("building.starseed.superconductor-foundry", 1, 2, ["recipe.starseed.stellar-alloy", "recipe.starseed.superconductor-strand"], "technology.starseed.research.01-superconductive-strands", [["item.starseed.regolith-simulant", 4], ["item.starseed.helium-3", 4]]),
  processor("building.starseed.fusion-pellet-plant", 2, 2, ["recipe.starseed.cryogenic-gel", "recipe.starseed.fusion-fuel-pellet"], "technology.starseed.research.02-starseed-alloys", [["item.starseed.superconductor-strand", 4], ["item.starseed.stellar-alloy", 4]]),
  processor("building.starseed.vacuum-ceramic-furnace", 2, 2, ["recipe.starseed.vacuum-ceramic"], "technology.starseed.research.03-fusion-fuel", [["item.starseed.superconductor-strand", 4], ["item.starseed.stellar-alloy", 4]]),
  processor("building.starseed.genomic-weaver", 2, 2, ["recipe.starseed.alternate-superconductor-strand", "recipe.starseed.genomic-substrate"], "technology.starseed.research.04-cryogenic-gels", [["item.starseed.fusion-fuel-pellet", 4], ["item.starseed.hull-lattice", 2]]),
  processor("building.starseed.ark-module-dock", 2, 2, ["recipe.starseed.ark-hull-section", "recipe.starseed.ark-propulsion-core", "recipe.starseed.field-coil", "recipe.starseed.hull-lattice"], "technology.starseed.build.02-habitat-ring-assembly", [["item.starseed.regolith-simulant", 6], ["item.starseed.helium-3", 6]]),
  processor("building.starseed.propulsion-assembly", 2, 2, ["recipe.starseed.ark-biosphere-capsule", "recipe.starseed.ark-navigation-core", "recipe.starseed.life-support-matrix", "recipe.starseed.navigation-crystal"], "technology.starseed.build.03-engine-clusters", [["item.starseed.hull-lattice", 4], ["item.starseed.helium-3", 6]]),
  processor("building.starseed.archive-synthesizer", 3, 3, ["recipe.starseed.alternate-ark-hull-section", "recipe.starseed.alternate-hull-lattice", "recipe.starseed.archive-wafer", "recipe.starseed.civilization-archive", "recipe.starseed.launch-guidance-unit", "recipe.starseed.radiation-shield"], "technology.starseed.build.04-command-spire", [["item.starseed.navigation-crystal", 4], ["item.starseed.superconductor-strand", 4]]),
  processor("building.starseed.navigation-observatory", 3, 3, ["recipe.starseed.destination-atlas", "recipe.starseed.starseed-charter"], "technology.starseed.research.05-vacuum-ceramics", [["item.starseed.ark-hull-section", 4], ["item.starseed.vacuum-ceramic", 4]]),
  processor("building.starseed.launch-manifold", 3, 3, ["recipe.starseed.ark-keel-module", "recipe.starseed.engine-cluster", "recipe.starseed.habitat-ring-segment"], "technology.starseed.build.05-seed-vault-construction", [["item.starseed.life-support-matrix", 6], ["item.starseed.archive-wafer", 4]]),
  extractor("building.starseed.extractor-superconductive-ore", 1, 1, ["extraction-group.starseed.superconductive-ore"], ["item.starseed.superconductive-ore"], "technology.starseed.gather.02-helium-three-extraction", [["item.starseed.regolith-simulant", 4], ["item.starseed.superconductor-strand", 2]]),
  extractor("building.starseed.extractor-stellar-ice", 1, 2, ["extraction-group.starseed.stellar-ice"], ["item.starseed.stellar-ice"], "technology.starseed.gather.03-superconductive-sorting", [["item.starseed.stellar-alloy", 4], ["item.starseed.hull-lattice", 2]]),
  extractor("building.starseed.extractor-vacuum-ceramic-dust", 1, 2, ["extraction-group.starseed.vacuum-ceramic-dust"], ["item.starseed.vacuum-ceramic-dust"], "technology.starseed.gather.04-stellar-ice-drilling", [["item.starseed.life-support-matrix", 4], ["item.starseed.superconductive-ore", 4]]),
  extractor("building.starseed.extractor-archive-culture", 2, 2, ["extraction-group.starseed.archive-culture"], ["item.starseed.archive-culture"], "technology.starseed.gather.05-vacuum-ceramic-powder", [["item.starseed.hull-lattice", 4], ["item.starseed.ark-propulsion-core", 2]])
]);

function processor(
  id: StarseedBuildingId,
  width: number,
  height: number,
  supportedRecipeIds: readonly string[],
  unlockTechnologyId: `technology.${string}`,
  buildCost: readonly StackTuple[]
): BuildingDefinition {
  const recipes = STARSEED_RECIPES.filter(({ id: recipeId }) =>
    supportedRecipeIds.includes(recipeId)
  );
  return definition({
    id,
    runtimeKind: "tuner",
    behavior: "process.recipe",
    width,
    height,
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: height },
        acceptsItemIds: uniqueItems(recipes.flatMap(({ input }) => input))
      },
      {
        id: "output.front",
        kind: "output",
        side: "front",
        offset: { right: width - 1, back: -1 },
        acceptsItemIds: uniqueItems(recipes.flatMap(({ output }) => output))
      }
    ],
    supportedRecipeIds: recipes.map(({ id: recipeId }) => recipeId),
    unlockTechnologyId,
    buildCost
  });
}

function extractor(
  id: StarseedBuildingId,
  width: number,
  height: number,
  supportedGroupIds: readonly `extraction-group.${string}`[],
  outputItemIds: readonly ItemStackDefinition["itemId"][],
  unlockTechnologyId: `technology.${string}`,
  buildCost: readonly StackTuple[]
): BuildingDefinition {
  const sourceCount = width * height;
  return definition({
    id,
    runtimeKind: "extractor",
    behavior: "extract.resource",
    width,
    height,
    ports: [{
      id: "output.front",
      kind: "output",
      side: "front",
      offset: { right: width - 1, back: -1 },
      acceptsItemIds: outputItemIds
    }],
    extractionCoverage: {
      sourceCells: "footprint",
      minSources: sourceCount,
      maxSources: sourceCount,
      requireSameResourceNodeId: true,
      supportedGroupIds
    },
    supportedRecipeIds: [],
    unlockTechnologyId,
    buildCost
  });
}

interface DefinitionInput {
  readonly id: StarseedBuildingId;
  readonly runtimeKind: BuildingDefinition["runtimeKind"];
  readonly behavior: BuildingDefinition["behavior"];
  readonly width: number;
  readonly height: number;
  readonly ports: BuildingDefinition["ports"];
  readonly extractionCoverage?: BuildingDefinition["extractionCoverage"];
  readonly supportedRecipeIds: readonly string[];
  readonly unlockTechnologyId: `technology.${string}`;
  readonly buildCost: readonly StackTuple[];
}

function definition(input: DefinitionInput): BuildingDefinition {
  return {
    id: input.id,
    runtimeKind: input.runtimeKind,
    placeable: true,
    nameKey: `content.${input.id}.name`,
    loreNameKey: null,
    descriptionKey: `content.${input.id}.description`,
    footprint: footprint(input.width, input.height),
    ports: input.ports,
    ...(input.extractionCoverage
      ? { extractionCoverage: input.extractionCoverage }
      : {}),
    behavior: input.behavior,
    supportedRecipeIds: input.supportedRecipeIds,
    assetSetId: STARSEED_BUILDING_ASSET_SET_IDS[input.id],
    unlockId: null,
    unlockTechnologyId: input.unlockTechnologyId,
    directional: true,
    rotatable: true,
    buildCost: stacks(input.buildCost),
    stats: input.runtimeKind === "extractor" ? { outputQueueCapacity: 3 } : {}
  };
}

function footprint(width: number, height: number): BuildingDefinition["footprint"] {
  return Array.from({ length: height }, (_, back) =>
    Array.from({ length: width }, (_unused, right) => ({ right, back }))
  ).flat();
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

function uniqueItems(
  stacksValue: readonly ItemStackDefinition[]
): readonly ItemStackDefinition["itemId"][] {
  return [...new Set(stacksValue.map(({ itemId }) => itemId))].sort();
}

export const STARSEED_ERA_BUILDINGS = STARSEED_BUILDINGS;
