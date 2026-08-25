import type {
  BuildingDefinition,
  ItemStackDefinition,
  PlaceableLightingCarrierDefinition
} from "../../content-model";
import { FRONTIER_RECIPES } from "./recipes";

type StackTuple = readonly [`item.${string}`, number];
type FootprintSize = "1x1" | "1x2" | "2x2" | "3x3";

export const FRONTIER_BUILDINGS: readonly BuildingDefinition[] = Object.freeze([
  extractor(
    "building.extractor.surface-mine",
    "surface-mine",
    "1x2",
    "footprint",
    "extraction-group.frontier-iron",
    "item.iron-ore",
    "technology.frontier.gather.01-surface-prospecting",
    "asset.building.extractor.surface-mine",
    [["item.wood-plank", 8], ["item.fireseed.flint", 6], ["item.fireseed.river-clay", 4]]
  ),
  extractor(
    "building.frontier.frontier-quarry",
    "frontier-quarry",
    "2x2",
    "footprint",
    "extraction-group.frontier-limestone",
    "item.frontier.limestone",
    "technology.frontier.gather.03-limestone-quarrying",
    "asset.building.frontier.frontier-quarry",
    [["item.frontier.iron-plate", 6], ["item.wood-plank", 8], ["item.fireseed.flint", 4]]
  ),
  processor(
    "ore-smelter", "1x2", ["recipe.frontier.iron-plate"],
    "technology.frontier.research.01-ore-refining",
    [["item.wood-plank", 10], ["item.fireseed.river-clay", 8], ["item.fireseed.flint", 8]]
  ),
  processor(
    "lime-kiln", "2x2", ["recipe.frontier.quicklime", "recipe.frontier.sulfur-compound"],
    "technology.frontier.research.02-lime-burning",
    [["item.frontier.iron-plate", 8], ["item.frontier.limestone", 10]]
  ),
  processor(
    "glassworks", "2x2", ["recipe.frontier.glass-blank", "recipe.frontier.glass-tube"],
    "technology.frontier.research.03-glass-forming",
    [["item.frontier.iron-plate", 10], ["item.frontier.quicklime", 8], ["item.frontier.quartz-sand", 12]]
  ),
  processor(
    "fiber-loom", "2x2", ["recipe.frontier.woven-mineral-cloth", "recipe.frontier.pressure-seal"],
    "technology.frontier.research.05-bearings-and-fasteners",
    [["item.frontier.mechanical-part", 6], ["item.frontier.hardwood-plank", 8], ["item.frontier.glass-tube", 4]]
  ),
  processor(
    "frame-assembler", "2x2", [
      "recipe.frontier.hardwood-plank", "recipe.frontier.structural-frame",
      "recipe.frontier.reinforced-panel", "recipe.frontier.settlement-beam"
    ],
    "technology.frontier.build.02-flow-splitting",
    [["item.frontier.iron-plate", 8], ["item.wood-plank", 10]]
  ),
  processor(
    "mechanical-workshop", "2x2", [
      "recipe.frontier.mechanical-part", "recipe.frontier.bearing-set",
      "recipe.frontier.fastener-set", "recipe.frontier.pump-core",
      "recipe.frontier.gear-train", "recipe.frontier.water-tank"
    ],
    "technology.frontier.research.04-mechanical-design",
    [["item.frontier.structural-frame", 6], ["item.frontier.glass-blank", 6], ["item.frontier.iron-plate", 10]]
  ),
  processor(
    "precision-bench", "3x3", [
      "recipe.frontier.survey-lens", "recipe.frontier.buffer-cassette",
      "recipe.frontier.outpost-service-kit", "recipe.frontier.service-conduit",
      "recipe.frontier.repair-crate", "recipe.frontier.field-medicine-kit"
    ],
    "technology.frontier.build.04-settlement-framing",
    [["item.frontier.mechanical-part", 6], ["item.frontier.glass-tube", 4], ["item.frontier.structural-frame", 4]]
  ),
  processor(
    "frontier-laboratory", "3x3", [
      "recipe.frontier.frontier-charter", "recipe.frontier.land-survey-map",
      "recipe.frontier.workshop-permit", "recipe.frontier.settlement-archive"
    ],
    "technology.frontier.research.05-bearings-and-fasteners",
    [["item.frontier.glass-tube", 12], ["item.frontier.mechanical-part", 12], ["item.frontier.reinforced-panel", 6]]
  ),
  processor(
    "roadworks-yard", "2x2", ["recipe.frontier.roadbed-slab"],
    "technology.frontier.build.03-roadbed-engineering",
    [["item.frontier.structural-frame", 4], ["item.frontier.quicklime", 8], ["item.fireseed.river-clay", 12]]
  ),
  passive(
    "frontier-civic-hall", "3x3",
    "technology.frontier.build.07-settlement-engineering",
    [["item.frontier.settlement-beam", 10], ["item.frontier.reinforced-panel", 8], ["item.frontier.frontier-charter", 1]],
    lighting("lighting-profile.frontier-civic-hall-hearth", 5, 600)
  ),
  extractor(
    "building.frontier.extractor-quartz-sand",
    "extractor-quartz-sand", "1x1", "anchor",
    "extraction-group.frontier-quartz-sand", "item.frontier.quartz-sand",
    "technology.frontier.gather.04-quartz-screening",
    "asset.building.frontier.extractor-quartz-sand",
    [["item.frontier.iron-plate", 6], ["item.frontier.quicklime", 4]]
  ),
  extractor(
    "building.frontier.extractor-sulfur-clay",
    "extractor-sulfur-clay", "1x2", "footprint",
    "extraction-group.frontier-sulfur-clay", "item.frontier.sulfur-clay",
    "technology.frontier.gather.05-sulfur-clay-handling",
    "asset.building.frontier.extractor-sulfur-clay",
    [["item.frontier.iron-plate", 6], ["item.frontier.glass-blank", 4], ["item.frontier.quartz-sand", 8]]
  ),
  extractor(
    "building.frontier.extractor-hardwood",
    "extractor-hardwood", "1x2", "footprint",
    "extraction-group.frontier-hardwood", "item.frontier.hardwood",
    "technology.frontier.gather.06-hardwood-management",
    "asset.building.frontier.extractor-hardwood",
    [["item.frontier.mechanical-part", 4], ["item.frontier.fastener-set", 6], ["item.frontier.sulfur-clay", 8]]
  ),
  extractor(
    "building.frontier.extractor-mineral-fiber",
    "extractor-mineral-fiber", "2x2", "footprint",
    "extraction-group.frontier-mineral-fiber", "item.frontier.mineral-fiber",
    "technology.frontier.gather.07-frontier-resource-atlas",
    "asset.building.frontier.extractor-mineral-fiber",
    [["item.frontier.iron-plate", 10], ["item.frontier.hardwood-plank", 8], ["item.frontier.survey-lens", 2]]
  ),
  passive(
    "enclosed-lantern", "1x1",
    "technology.frontier.build.05-service-conduits",
    [["item.frontier.iron-plate", 2], ["item.frontier.glass-blank", 2], ["item.frontier.sulfur-compound", 1]],
    lighting("lighting-profile.frontier-enclosed-lantern", 6, 680)
  )
]);

function extractor(
  id: `building.${string}`,
  slug: string,
  size: FootprintSize,
  sourceCells: "anchor" | "footprint",
  groupId: `extraction-group.${string}`,
  itemId: `item.${string}`,
  unlockTechnologyId: `technology.${string}`,
  assetSetId: `asset.${string}`,
  buildCost: readonly StackTuple[]
): BuildingDefinition {
  const footprint = footprintFor(size);
  return {
    id,
    runtimeKind: "extractor",
    placeable: true,
    nameKey: `content.building.${id.replace("building.", "")}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.${id.replace("building.", "")}.description`,
    footprint,
    ports: [{
      id: "output.front",
      kind: "output",
      side: "front",
      offset: { right: size.startsWith("1") ? 0 : 1, back: -1 },
      acceptsItemIds: [itemId]
    }],
    behavior: "extract.resource",
    extractionCoverage: {
      sourceCells,
      minSources: footprint.length,
      maxSources: footprint.length,
      requireSameResourceNodeId: true,
      supportedGroupIds: [groupId]
    },
    supportedRecipeIds: [],
    assetSetId,
    unlockId: null,
    unlockTechnologyId,
    directional: true,
    rotatable: true,
    buildCost: stacks(buildCost),
    stats: { outputQueueCapacity: 3 }
  };
}

function processor(
  slug: string,
  size: FootprintSize,
  supportedRecipeIds: readonly `recipe.${string}`[],
  unlockTechnologyId: `technology.${string}`,
  buildCost: readonly StackTuple[]
): BuildingDefinition {
  const recipes = supportedRecipeIds.map((recipeId) => {
    const recipe = FRONTIER_RECIPES.find(({ id }) => id === recipeId);
    if (!recipe) throw new Error(`${slug} references unknown ${recipeId}`);
    return recipe;
  });
  const width = Number(size[0]);
  const height = Number(size[2]);
  return {
    id: `building.frontier.${slug}`,
    runtimeKind: "tuner",
    placeable: true,
    nameKey: `content.building.frontier.${slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.frontier.${slug}.description`,
    footprint: footprintFor(size),
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: height },
        acceptsItemIds: uniqueSorted(
          recipes.flatMap(({ input }) => input.map(({ itemId }) => itemId))
        )
      },
      {
        id: "output.front",
        kind: "output",
        side: "front",
        offset: { right: width - 1, back: -1 },
        acceptsItemIds: uniqueSorted(
          recipes.flatMap(({ output }) => output.map(({ itemId }) => itemId))
        )
      }
    ],
    behavior: "process.recipe",
    supportedRecipeIds,
    assetSetId: `asset.building.frontier.${slug}`,
    unlockId: null,
    unlockTechnologyId,
    directional: true,
    rotatable: true,
    buildCost: stacks(buildCost),
    stats: {}
  };
}

function passive(
  slug: string,
  size: FootprintSize,
  unlockTechnologyId: `technology.${string}`,
  buildCost: readonly StackTuple[],
  lightingCarrier: PlaceableLightingCarrierDefinition
): BuildingDefinition {
  return {
    id: `building.frontier.${slug}`,
    runtimeKind: "passive",
    placeable: true,
    nameKey: `content.building.frontier.${slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.frontier.${slug}.description`,
    footprint: footprintFor(size),
    ports: [],
    behavior: "passive.presentation",
    supportedRecipeIds: [],
    assetSetId: `asset.building.frontier.${slug}`,
    unlockId: null,
    unlockTechnologyId,
    directional: false,
    rotatable: false,
    buildCost: stacks(buildCost),
    lightingCarrier,
    stats: {}
  };
}

function lighting(
  profileId: PlaceableLightingCarrierDefinition["profileId"],
  rangeCells: number,
  clarityPermille: number
): PlaceableLightingCarrierDefinition {
  return {
    profileId,
    shape: "radial",
    rangeCells,
    clarityPermille,
    colorTemperatureKelvin: 2800,
    activePhaseIds: ["calendar-phase.dusk", "calendar-phase.night"],
    authorityMode: "presentation-always-on",
    fuelCost: null,
    powerCost: null,
    manualSwitch: false
  };
}

function footprintFor(size: FootprintSize) {
  const width = Number(size[0]);
  const height = Number(size[2]);
  return Array.from({ length: width * height }, (_, index) => ({
    right: index % width,
    back: Math.floor(index / width)
  }));
}

function stacks(values: readonly StackTuple[]): readonly ItemStackDefinition[] {
  return values.map(([itemId, amount]) => ({ itemId, amount }));
}

function uniqueSorted<T extends string>(values: readonly T[]): readonly T[] {
  return [...new Set(values)].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
}

export const FRONTIER_ERA_BUILDINGS = FRONTIER_BUILDINGS;
