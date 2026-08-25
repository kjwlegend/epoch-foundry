import type { BuildingDefinition } from "../../content-model";
import {
  FOUNDATION_BELT_BUILDING,
  FOUNDATION_EXTRACTOR_BUILDING,
  FOUNDATION_FOUR_PHASE_SPLITTER_BUILDING,
  FOUNDATION_HUB_BUILDING,
  FOUNDATION_THREE_PHASE_SPLITTER_BUILDING
} from "../../buildings/foundation-buildings";

const EXTRACTOR_OUTPUT_PORT = {
  id: "output.front",
  kind: "output",
  side: "front",
  offset: { right: 0, back: -1 }
} as const;

export const FIRESEED_BUILDINGS: readonly BuildingDefinition[] = [
  extractor(
    "building.fireseed.extractor-river-clay",
    "river-clay",
    [{ right: 0, back: 0 }],
    "anchor",
    "extraction-group.fireseed-river-clay",
    "item.fireseed.river-clay",
    "technology.fireseed.gather.02-hand-sampling",
    "asset.building.fireseed.extractor-river-clay",
    [
      { itemId: "item.wood", amount: 6 },
      { itemId: "item.fireseed.fiber-grass", amount: 4 }
    ]
  ),
  extractor(
    "building.fireseed.extractor-flint",
    "flint",
    [{ right: 0, back: 0 }, { right: 0, back: 1 }],
    "footprint",
    "extraction-group.fireseed-flint",
    "item.fireseed.flint",
    "technology.fireseed.gather.03-forestry",
    "asset.building.fireseed.extractor-flint",
    [
      { itemId: "item.wood-plank", amount: 4 },
      { itemId: "item.fireseed.river-clay", amount: 4 }
    ]
  ),
  extractor(
    "building.fireseed.extractor-moss-gel",
    "moss-gel",
    [{ right: 0, back: 0 }, { right: 0, back: 1 }],
    "footprint",
    "extraction-group.fireseed-moss-gel",
    "item.fireseed.moss-gel",
    "technology.fireseed.gather.04-shallow-extraction",
    "asset.building.fireseed.extractor-moss-gel",
    [
      { itemId: "item.wood-plank", amount: 6 },
      { itemId: "item.fireseed.flint", amount: 4 }
    ]
  ),
  extractor(
    "building.fireseed.extractor-salt-crystal",
    "salt-crystal",
    [
      { right: 0, back: 0 }, { right: 1, back: 0 },
      { right: 0, back: 1 }, { right: 1, back: 1 }
    ],
    "footprint",
    "extraction-group.fireseed-salt-crystal",
    "item.fireseed.salt-crystal",
    "technology.fireseed.gather.05-resource-marking",
    "asset.building.fireseed.extractor-salt-crystal",
    [
      { itemId: "item.wood-plank", amount: 8 },
      { itemId: "item.fireseed.river-clay", amount: 6 },
      { itemId: "item.fireseed.moss-gel", amount: 4 }
    ]
  ),
  {
    id: "building.extractor.forestry",
    runtimeKind: "extractor",
    placeable: true,
    nameKey: "content.building.extractor.forestry.name",
    loreNameKey: null,
    descriptionKey:
      "content.building.extractor.forestry.description",
    footprint: [
      { right: 0, back: 0 },
      { right: 1, back: 0 },
      { right: 0, back: 1 },
      { right: 1, back: 1 }
    ],
    ports: [
      {
        ...EXTRACTOR_OUTPUT_PORT,
        acceptsItemIds: ["item.wood"]
      }
    ],
    behavior: "extract.resource",
    extractionCoverage: {
      sourceCells: "footprint",
      minSources: 1,
      maxSources: 1,
      requireSameResourceNodeId: true,
      supportedGroupIds: [
        "extraction-group.renewable-forest"
      ]
    },
    supportedRecipeIds: [],
    assetSetId: "asset.building.extractor.forestry",
    unlockId: null,
    unlockTechnologyId: "technology.fireseed.gather.04-shallow-extraction",
    buildCost: [
      { itemId: "item.wood-plank", amount: 8 },
      { itemId: "item.fireseed.fiber-grass", amount: 6 },
      { itemId: "item.fireseed.flint", amount: 4 }
    ],
    stats: { outputQueueCapacity: 3 }
  },
  {
    id: "building.processor.material-converter",
    runtimeKind: "tuner",
    placeable: true,
    nameKey: "content.building.material-converter.name",
    loreNameKey: null,
    descriptionKey:
      "content.building.material-converter.description",
    footprint: [{ right: 0, back: 0 }],
    ports: [
      {
        id: "input.back",
        kind: "input",
        side: "back",
        offset: { right: 0, back: 1 },
        acceptsItemIds: ["item.wood"]
      },
      {
        id: "output.front",
        kind: "output",
        side: "front",
        offset: { right: 0, back: -1 },
        acceptsItemIds: ["item.wood-plank"]
      }
    ],
    behavior: "process.recipe",
    supportedRecipeIds: ["recipe.saw-wood-plank"],
    assetSetId: "asset.building.processor.material-converter",
    unlockId: null,
    buildCost: [{ itemId: "item.wood", amount: 6 }],
    stats: {}
  },
  passiveLight(
    "building.fireseed.torch",
    "torch",
    [{ right: 0, back: 0 }],
    "lighting-profile.fireseed-torch",
    4,
    550,
    2400,
    [{ itemId: "item.wood", amount: 2 }, { itemId: "item.fireseed.fiber-grass", amount: 4 }]
  ),
  passiveLight(
    "building.fireseed.campfire",
    "campfire",
    [
      { right: 0, back: 0 }, { right: 1, back: 0 },
      { right: 0, back: 1 }, { right: 1, back: 1 }
    ],
    "lighting-profile.fireseed-campfire",
    7,
    780,
    2000,
    [
      { itemId: "item.wood", amount: 4 },
      { itemId: "item.fireseed.river-clay", amount: 4 },
      { itemId: "item.fireseed.flint", amount: 4 }
    ]
  ),
  passiveInfrastructure({
    id: "building.fireseed.scouting-outpost",
    slug: "scouting-outpost",
    assetSetId: "asset.building.fireseed.scouting-outpost",
    directional: false,
    rotatable: false,
    explorationRevealRadiusCells: 5,
    buildCost: [
      { itemId: "item.wood-plank", amount: 6 },
      { itemId: "item.fireseed.fiber-grass", amount: 4 }
    ]
  }),
  passiveInfrastructure({
    id: "building.fireseed.palisade-fence",
    slug: "palisade-fence",
    assetSetId: "asset.building.fireseed.palisade-fence",
    directional: true,
    rotatable: true,
    continuousPlacement: "orthogonal-line",
    buildCost: [{ itemId: "item.wood", amount: 2 }]
  })
];

/** Root-era projection preserving the historical fifteen-building order. */
export const FIRESEED_ERA_BUILDINGS: readonly BuildingDefinition[] = [
  FOUNDATION_BELT_BUILDING,
  FOUNDATION_EXTRACTOR_BUILDING,
  FOUNDATION_THREE_PHASE_SPLITTER_BUILDING,
  FOUNDATION_FOUR_PHASE_SPLITTER_BUILDING,
  ...FIRESEED_BUILDINGS,
  FOUNDATION_HUB_BUILDING
];

function extractor(
  id: `building.${string}`,
  slug: string,
  footprint: readonly { readonly right: number; readonly back: number }[],
  sourceCells: "anchor" | "footprint",
  groupId: `extraction-group.${string}`,
  itemId: `item.${string}`,
  unlockTechnologyId: `technology.${string}`,
  assetSetId: `asset.building.${string}`,
  buildCost: NonNullable<BuildingDefinition["buildCost"]>
): BuildingDefinition {
  return {
    id,
    runtimeKind: "extractor",
    placeable: true,
    nameKey: `content.building.fireseed.extractor-${slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.fireseed.extractor-${slug}.description`,
    footprint,
    ports: [{ ...EXTRACTOR_OUTPUT_PORT, acceptsItemIds: [itemId] }],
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
    buildCost,
    stats: { outputQueueCapacity: 3 }
  };
}

function passiveLight(
  id: "building.fireseed.torch" | "building.fireseed.campfire",
  slug: "torch" | "campfire",
  footprint: readonly { readonly right: number; readonly back: number }[],
  profileId: "lighting-profile.fireseed-torch" | "lighting-profile.fireseed-campfire",
  rangeCells: number,
  clarityPermille: number,
  colorTemperatureKelvin: number,
  buildCost: readonly { readonly itemId: `item.${string}`; readonly amount: number }[]
): BuildingDefinition {
  return {
    id,
    runtimeKind: "passive",
    placeable: true,
    nameKey: `content.building.fireseed.${slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.fireseed.${slug}.description`,
    footprint,
    ports: [],
    behavior: "passive.presentation",
    supportedRecipeIds: [],
    assetSetId: id === "building.fireseed.torch"
      ? "asset.building.fireseed.torch"
      : "asset.building.fireseed.campfire",
    unlockId: null,
    unlockTechnologyId: "technology.fireseed.build.03-timber-structure",
    directional: false,
    rotatable: false,
    buildCost,
    lightingCarrier: {
      profileId,
      shape: "radial",
      rangeCells,
      clarityPermille,
      colorTemperatureKelvin,
      activePhaseIds: ["calendar-phase.dusk", "calendar-phase.night"],
      authorityMode: "presentation-always-on",
      fuelCost: null,
      powerCost: null,
      manualSwitch: false
    },
    stats: {}
  };
}

function passiveInfrastructure(options: {
  readonly id:
    | "building.fireseed.scouting-outpost"
    | "building.fireseed.palisade-fence";
  readonly slug: "scouting-outpost" | "palisade-fence";
  readonly assetSetId:
    | "asset.building.fireseed.scouting-outpost"
    | "asset.building.fireseed.palisade-fence";
  readonly directional: boolean;
  readonly rotatable: boolean;
  readonly continuousPlacement?: "orthogonal-line";
  readonly explorationRevealRadiusCells?: number;
  readonly buildCost: readonly {
    readonly itemId: `item.${string}`;
    readonly amount: number;
  }[];
}): BuildingDefinition {
  return {
    id: options.id,
    runtimeKind: "passive",
    placeable: true,
    nameKey: `content.building.fireseed.${options.slug}.name`,
    loreNameKey: null,
    descriptionKey: `content.building.fireseed.${options.slug}.description`,
    footprint: [{ right: 0, back: 0 }],
    ports: [],
    behavior: "passive.infrastructure",
    supportedRecipeIds: [],
    assetSetId: options.assetSetId,
    unlockId: null,
    unlockTechnologyId: options.id === "building.fireseed.scouting-outpost"
      ? "technology.fireseed.basic-construction"
      : "technology.fireseed.build.03-timber-structure",
    directional: options.directional,
    rotatable: options.rotatable,
    ...(options.continuousPlacement === undefined
      ? {}
      : { continuousPlacement: options.continuousPlacement }),
    ...(options.explorationRevealRadiusCells === undefined
      ? {}
      : {
          explorationRevealRadiusCells:
            options.explorationRevealRadiusCells
        }),
    buildCost: options.buildCost,
    stats: {}
  };
}
