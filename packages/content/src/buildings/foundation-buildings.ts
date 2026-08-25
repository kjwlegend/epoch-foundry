import type { ItemId } from "@fluxloom/sim";
import type { BuildingDefinition } from "../content-model";
import { FIRESEED_ERA_ITEMS } from "../eras/fireseed/items";
import { FRONTIER_ITEM_IDS } from "../eras/frontier/items";

const FOUNDATION_ACCEPTED_ITEM_IDS: readonly ItemId[] = [
  ...FIRESEED_ERA_ITEMS.map(({ id }) => id),
  ...FRONTIER_ITEM_IDS.filter((itemId) => itemId !== "item.iron-ore")
];

const EXTRACTOR_OUTPUT_PORT = {
  id: "output.front",
  kind: "output",
  side: "front",
  offset: { right: 0, back: -1 }
} as const;

export const FOUNDATION_BELT_BUILDING: BuildingDefinition = {
  id: "building.belt",
  runtimeKind: "belt",
  placeable: true,
  nameKey: "content.building.belt.name",
  loreNameKey: null,
  descriptionKey: "content.building.belt.description",
  footprint: [{ right: 0, back: 0 }],
  ports: [
    {
      id: "input.back",
      kind: "input",
      side: "back",
      offset: { right: 0, back: 1 },
      acceptsItemIds: FOUNDATION_ACCEPTED_ITEM_IDS
    },
    {
      id: "output.front",
      kind: "output",
      side: "front",
      offset: { right: 0, back: -1 },
      acceptsItemIds: FOUNDATION_ACCEPTED_ITEM_IDS
    }
  ],
  behavior: "transport.single-lane",
  supportedRecipeIds: [],
  assetSetId: "asset.building.transport-belt",
  unlockId: null,
  continuousPlacement: "orthogonal-line",
  buildCost: [{ itemId: "item.wood", amount: 1 }],
  stats: { progressPerTick: 145 }
};

export const FOUNDATION_EXTRACTOR_BUILDING: BuildingDefinition = {
  id: "building.extractor",
  runtimeKind: "extractor",
  placeable: true,
  nameKey: "content.building.extractor.name",
  loreNameKey: null,
  descriptionKey: "content.building.extractor.description",
  footprint: [{ right: 0, back: 0 }],
  ports: [
    {
      ...EXTRACTOR_OUTPUT_PORT,
      acceptsItemIds: [
        "item.wood",
        "item.fireseed.fiber-grass",
        "item.gold-ore"
      ]
    }
  ],
  behavior: "extract.resource",
  extractionCoverage: {
    sourceCells: "anchor",
    minSources: 1,
    maxSources: 1,
    requireSameResourceNodeId: true,
    supportedGroupIds: [
      "extraction-group.renewable-forest",
      "extraction-group.fireseed-fiber-grass",
      "extraction-group.gold-surface"
    ]
  },
  supportedRecipeIds: [],
  assetSetId: "asset.building.extractor.basic",
  unlockId: null,
  buildCost: [{ itemId: "item.wood", amount: 4 }],
  stats: { outputQueueCapacity: 3 }
};

export const FOUNDATION_THREE_PHASE_SPLITTER_BUILDING = splitter(
  "building.logistics.three-phase-splitter",
  "splitter",
  "transport.round-robin-splitter-v1",
  [{ right: 0, back: 0 }],
  [
    port("input.back", "input", "back", 0, 1),
    port("output.left", "output", "left", -1, 0),
    port("output.right", "output", "right", 1, 0)
  ],
  "technology.fireseed.build.02-single-line-transport",
  "asset.building.logistics.three-phase-splitter",
  [
    { itemId: "item.wood-plank", amount: 4 },
    { itemId: "item.fireseed.fiber-grass", amount: 4 }
  ]
);

export const FOUNDATION_FOUR_PHASE_SPLITTER_BUILDING = splitter(
  "building.logistics.four-phase-splitter",
  "splitter-four-phase",
  "transport.dual-input-four-phase-splitter-v1",
  [{ right: 0, back: 0 }, { right: 1, back: 0 }],
  [
    port("input.left", "input", "back", 0, 1),
    port("input.right", "input", "back", 1, 1),
    port("output.left", "output", "front", 0, -1),
    port("output.right", "output", "front", 1, -1)
  ],
  "technology.fireseed.build.03-timber-structure",
  "asset.building.logistics.four-phase-splitter",
  [
    { itemId: "item.wood-plank", amount: 8 },
    { itemId: "item.fireseed.fiber-grass", amount: 8 },
    { itemId: "item.fireseed.flint", amount: 4 }
  ]
);

export const FOUNDATION_HUB_BUILDING: BuildingDefinition = {
  id: "building.hub",
  runtimeKind: "hub",
  placeable: false,
  nameKey: "content.building.research-core.name",
  loreNameKey: null,
  descriptionKey: "content.building.research-core.description",
  footprint: [
    { right: -1, back: -1 },
    { right: 0, back: -1 },
    { right: 1, back: -1 },
    { right: -1, back: 0 },
    { right: 0, back: 0 },
    { right: 1, back: 0 },
    { right: -1, back: 1 },
    { right: 0, back: 1 },
    { right: 1, back: 1 }
  ],
  ports: [
    {
      id: "input.all",
      kind: "input",
      side: "all",
      offset: { right: 0, back: 0 },
      acceptsItemIds: FOUNDATION_ACCEPTED_ITEM_IDS
    },
    {
      id: "output.dispatch",
      kind: "output",
      side: "right",
      offset: { right: 2, back: 0 },
      acceptsItemIds: FOUNDATION_ACCEPTED_ITEM_IDS
    }
  ],
  behavior: "deliver.all",
  supportedRecipeIds: [],
  assetSetId: "asset.building.facility.research-core",
  unlockId: null,
  explorationRevealRadiusCells: 10,
  stats: {}
};

export const FOUNDATION_BUILDINGS: readonly BuildingDefinition[] = [
  FOUNDATION_BELT_BUILDING,
  FOUNDATION_EXTRACTOR_BUILDING,
  FOUNDATION_THREE_PHASE_SPLITTER_BUILDING,
  FOUNDATION_FOUR_PHASE_SPLITTER_BUILDING,
  FOUNDATION_HUB_BUILDING
];

function port(
  id: string,
  kind: "input" | "output",
  side: "front" | "back" | "left" | "right",
  right: number,
  back: number
) {
  return {
    id,
    kind,
    side,
    offset: { right, back },
    acceptsItemIds: FOUNDATION_ACCEPTED_ITEM_IDS
  } as const;
}

function splitter(
  id: `building.${string}`,
  runtimeKind: "splitter" | "splitter-four-phase",
  behavior: "transport.round-robin-splitter-v1" |
    "transport.dual-input-four-phase-splitter-v1",
  footprint: readonly { readonly right: number; readonly back: number }[],
  ports: BuildingDefinition["ports"],
  unlockTechnologyId: `technology.${string}`,
  assetSetId: `asset.${string}`,
  buildCost: NonNullable<BuildingDefinition["buildCost"]>
): BuildingDefinition {
  const slug = id.replace("building.logistics.", "");
  return {
    id,
    runtimeKind,
    placeable: true,
    nameKey: `content.building.logistics.${slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.logistics.${slug}.description`,
    footprint,
    ports,
    behavior,
    supportedRecipeIds: [],
    assetSetId,
    unlockId: null,
    unlockTechnologyId,
    directional: true,
    rotatable: true,
    buildCost,
    stats: {}
  };
}
