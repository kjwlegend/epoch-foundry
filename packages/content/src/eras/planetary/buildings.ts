import type {
  BuildingDefinition,
  ItemStackDefinition
} from "../../content-model";
import { PLANETARY_RECIPES } from "./recipes";

type StackTuple = readonly [ItemStackDefinition["itemId"], number];

const PLANETARY_BUILDING_ASSET_SET_IDS = Object.freeze({
  "building.planetary.biosampler": "asset.building.planetary.biosampler",
  "building.planetary.bioreactor": "asset.building.planetary.bioreactor",
  "building.planetary.titanium-smelter": "asset.building.planetary.titanium-smelter",
  "building.planetary.water-purifier": "asset.building.planetary.water-purifier",
  "building.planetary.nutrient-cultivator": "asset.building.planetary.nutrient-cultivator",
  "building.planetary.composite-press": "asset.building.planetary.composite-press",
  "building.planetary.life-support-assembler": "asset.building.planetary.life-support-assembler",
  "building.planetary.orbital-fabricator": "asset.building.planetary.orbital-fabricator",
  "building.planetary.ecological-institute": "asset.building.planetary.ecological-institute",
  "building.planetary.orbital-yard": "asset.building.planetary.orbital-yard",
  "building.planetary.extractor-titanium-sand": "asset.building.planetary.extractor-titanium-sand",
  "building.planetary.extractor-atmospheric-nitrogen": "asset.building.planetary.extractor-atmospheric-nitrogen",
  "building.planetary.extractor-saline-water": "asset.building.planetary.extractor-saline-water",
  "building.planetary.extractor-microbial-culture": "asset.building.planetary.extractor-microbial-culture"
} as const);

type PlanetaryBuildingId = keyof typeof PLANETARY_BUILDING_ASSET_SET_IDS;

export const PLANETARY_BUILDINGS: readonly BuildingDefinition[] = Object.freeze([
  extractor("building.planetary.biosampler", 1, 1, [
    "extraction-group.planetary.algae-biomass",
    "extraction-group.planetary.basalt-fiber"
  ], ["item.planetary.algae-biomass", "item.planetary.basalt-fiber"], "technology.planetary.gather.01-remote-survey", [["item.automation.control-circuit", 2], ["item.automation.robot-chassis", 2], ["item.electric.power-unit", 1]]),
  processor("building.planetary.bioreactor", 1, 2, ["recipe.planetary.bio-resin"], "technology.planetary.research.01-bio-resins", [["item.planetary.algae-biomass", 4], ["item.planetary.basalt-fiber", 2], ["item.automation.control-circuit", 2]]),
  processor("building.planetary.titanium-smelter", 2, 2, ["recipe.planetary.composite-fiber"], "technology.planetary.research.01-bio-resins", [["item.planetary.algae-biomass", 4], ["item.planetary.basalt-fiber", 4], ["item.automation.robot-chassis", 1]]),
  processor("building.planetary.water-purifier", 2, 2, ["recipe.planetary.ammonia", "recipe.planetary.titanium-plate"], "technology.planetary.research.02-composite-engineering", [["item.planetary.bio-resin", 4], ["item.planetary.composite-fiber", 4], ["item.automation.control-circuit", 2]]),
  processor("building.planetary.nutrient-cultivator", 2, 2, ["recipe.planetary.alternate-bio-resin", "recipe.planetary.nutrient-gel", "recipe.planetary.purified-water"], "technology.planetary.research.03-water-cycles", [["item.planetary.titanium-plate", 4], ["item.planetary.ammonia", 4], ["item.planetary.bio-resin", 2]]),
  processor("building.planetary.composite-press", 2, 2, ["recipe.planetary.composite-panel", "recipe.planetary.ecological-substrate", "recipe.planetary.habitat-seal", "recipe.planetary.life-support-medium"], "technology.planetary.build.02-habitat-sealing", [["item.planetary.bio-resin", 4], ["item.planetary.composite-fiber", 4], ["item.planetary.basalt-fiber", 2]]),
  processor("building.planetary.life-support-assembler", 2, 2, ["recipe.planetary.carbon-scrubber", "recipe.planetary.life-support-membrane", "recipe.planetary.orbital-ceramic", "recipe.planetary.water-recycler-core"], "technology.planetary.build.03-orbital-trusses", [["item.planetary.composite-panel", 4], ["item.planetary.habitat-seal", 4], ["item.planetary.titanium-plate", 2]]),
  processor("building.planetary.orbital-fabricator", 3, 3, ["recipe.planetary.alternate-composite-panel", "recipe.planetary.alternate-ecological-substrate", "recipe.planetary.climate-regulator", "recipe.planetary.cryogenic-pipe", "recipe.planetary.orbital-component", "recipe.planetary.radiation-laminate"], "technology.planetary.build.04-cargo-capsule-routing", [["item.planetary.life-support-membrane", 4], ["item.planetary.orbital-ceramic", 4], ["item.planetary.composite-panel", 2]]),
  processor("building.planetary.ecological-institute", 3, 3, ["recipe.planetary.biosphere-seed-bank", "recipe.planetary.planetary-census-core"], "technology.planetary.research.05-life-support-science", [["item.planetary.climate-regulator", 4], ["item.planetary.orbital-component", 4], ["item.automation.control-cabinet", 2]]),
  processor("building.planetary.orbital-yard", 3, 3, ["recipe.planetary.continuity-charter"], "technology.planetary.build.07-planetary-network-engineering", [["item.planetary.biosphere-seed-bank", 2], ["item.planetary.planetary-census-core", 2], ["item.planetary.orbital-component", 4]]),
  extractor("building.planetary.extractor-titanium-sand", 1, 1, ["extraction-group.planetary.titanium-sand"], ["item.planetary.titanium-sand"], "technology.planetary.gather.02-biological-extraction", [["item.planetary.algae-biomass", 4], ["item.planetary.basalt-fiber", 4]]),
  extractor("building.planetary.extractor-atmospheric-nitrogen", 1, 2, ["extraction-group.planetary.atmospheric-nitrogen"], ["item.planetary.atmospheric-nitrogen"], "technology.planetary.gather.03-atmospheric-harvesting", [["item.planetary.bio-resin", 4], ["item.planetary.composite-fiber", 4]]),
  extractor("building.planetary.extractor-saline-water", 1, 2, ["extraction-group.planetary.saline-water"], ["item.planetary.saline-water"], "technology.planetary.gather.04-titanium-mining", [["item.planetary.titanium-plate", 4], ["item.planetary.ammonia", 2]]),
  extractor("building.planetary.extractor-microbial-culture", 2, 2, ["extraction-group.planetary.microbial-culture"], ["item.planetary.microbial-culture"], "technology.planetary.gather.05-saline-pumping", [["item.planetary.purified-water", 4], ["item.planetary.nutrient-gel", 2]])
]);

function processor(
  id: PlanetaryBuildingId,
  width: number,
  height: number,
  supportedRecipeIds: readonly string[],
  unlockTechnologyId: `technology.${string}`,
  buildCost: readonly StackTuple[]
): BuildingDefinition {
  const recipes = PLANETARY_RECIPES.filter(({ id: recipeId }) =>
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
  id: PlanetaryBuildingId,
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
  readonly id: PlanetaryBuildingId;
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
    assetSetId: PLANETARY_BUILDING_ASSET_SET_IDS[input.id],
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

export const PLANETARY_ERA_BUILDINGS = PLANETARY_BUILDINGS;
