import type { ResourceDistributionDefinition } from "@fluxloom/sim";

const SIX_FIRESEED_NODE_IDS = [
  "resource-node.forest",
  "resource-node.fireseed.fiber-grass",
  "resource-node.fireseed.river-clay",
  "resource-node.fireseed.flint",
  "resource-node.fireseed.moss-gel",
  "resource-node.fireseed.salt-crystal"
] as const;

const SIX_FRONTIER_NODE_IDS = [
  "resource-node.iron-surface",
  "resource-node.frontier.limestone",
  "resource-node.frontier.quartz-sand",
  "resource-node.frontier.sulfur-clay",
  "resource-node.frontier.hardwood",
  "resource-node.frontier.mineral-fiber"
] as const;

const SIX_STEAM_NODE_IDS = [
  "resource-node.coal-layer",
  "resource-node.steam.tar-sand",
  "resource-node.steam.graphite",
  "resource-node.steam.sulfur-crystal",
  "resource-node.steam.hot-spring-brine",
  "resource-node.steam.iron-rich-clay"
] as const;

const SIX_ELECTRIC_NODE_IDS = [
  "resource-node.copper-vein",
  "resource-node.electric.zinc-ore",
  "resource-node.electric.nickel-ore",
  "resource-node.electric.mica",
  "resource-node.electric.silver-sand",
  "resource-node.electric.quartz-crystal"
] as const;

const SIX_AUTOMATION_NODE_IDS = [
  "resource-node.gold-surface",
  "resource-node.automation.rare-earth-ore",
  "resource-node.automation.cobalt-ore",
  "resource-node.automation.lithium-brine",
  "resource-node.automation.optical-crystal",
  "resource-node.automation.polymer-feedstock"
] as const;

const SIX_PLANETARY_NODE_IDS = [
  "resource-node.planetary.algae-biomass",
  "resource-node.planetary.basalt-fiber",
  "resource-node.planetary.titanium-sand",
  "resource-node.planetary.atmospheric-nitrogen",
  "resource-node.planetary.saline-water",
  "resource-node.planetary.microbial-culture"
] as const;

const SIX_STARSEED_NODE_IDS = [
  "resource-node.starseed.regolith-simulant",
  "resource-node.starseed.helium-3",
  "resource-node.starseed.superconductive-ore",
  "resource-node.starseed.stellar-ice",
  "resource-node.starseed.vacuum-ceramic-dust",
  "resource-node.starseed.archive-culture"
] as const;

type CurrentResourceNodeId =
  | (typeof SIX_FIRESEED_NODE_IDS)[number]
  | (typeof SIX_FRONTIER_NODE_IDS)[number]
  | (typeof SIX_STEAM_NODE_IDS)[number]
  | (typeof SIX_ELECTRIC_NODE_IDS)[number]
  | (typeof SIX_AUTOMATION_NODE_IDS)[number]
  | (typeof SIX_PLANETARY_NODE_IDS)[number]
  | (typeof SIX_STARSEED_NODE_IDS)[number];

/** Finite generation v11. Frozen placements make all CURRENT era inputs reachable. */
export const MATERIAL_RESOURCE_DISTRIBUTION:
  ResourceDistributionDefinition = {
    version: 11,
    worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
    generatedClusterSize: 2,
    exclusionRadius: 3,
    densityModulo: 17,
    fixedPlacements: [
      ...patch("resource-node.forest", [
        { x: -6, y: 0 }, { x: -7, y: 0 },
        { x: -6, y: 1 }, { x: -7, y: 1 }
      ]),
      ...patch("resource-node.fireseed.fiber-grass", [
        { x: 0, y: -6 }, { x: 1, y: -6 },
        { x: 0, y: -7 }, { x: 1, y: -7 }
      ]),
      ...patch("resource-node.fireseed.river-clay", [
        { x: 6, y: 0 }, { x: 7, y: 0 },
        { x: 6, y: 1 }, { x: 7, y: 1 }
      ]),
      ...patch("resource-node.fireseed.flint", [
        { x: -1, y: 8 }, { x: -1, y: 9 },
        { x: 0, y: 8 }, { x: 0, y: 9 }
      ]),
      ...patch("resource-node.fireseed.moss-gel", [
        { x: -10, y: -2 }, { x: -10, y: -1 },
        { x: -9, y: -2 }, { x: -9, y: -1 }
      ]),
      ...patch("resource-node.fireseed.salt-crystal", [
        { x: 8, y: -9 }, { x: 9, y: -9 },
        { x: 8, y: -8 }, { x: 9, y: -8 }
      ]),
      ...patch("resource-node.iron-surface", [
        { x: 16, y: -4 }, { x: 16, y: -3 }
      ]),
      ...patch("resource-node.frontier.limestone", [
        { x: 20, y: -18 }, { x: 21, y: -18 },
        { x: 20, y: -17 }, { x: 21, y: -17 }
      ]),
      ...patch("resource-node.frontier.quartz-sand", [
        { x: 11, y: -17 }, { x: 12, y: -17 }, { x: 13, y: -17 }
      ]),
      ...patch("resource-node.frontier.sulfur-clay", [
        { x: 6, y: -17 }, { x: 6, y: -16 }
      ]),
      ...patch("resource-node.frontier.hardwood", [
        { x: 21, y: -8 }, { x: 21, y: -7 }
      ]),
      ...patch("resource-node.frontier.mineral-fiber", [
        { x: 13, y: -22 }, { x: 14, y: -22 },
        { x: 13, y: -21 }, { x: 14, y: -21 }
      ]),
      ...patch("resource-node.coal-layer", [
        { x: 8, y: 16 }, { x: 8, y: 17 }
      ]),
      ...patch("resource-node.steam.tar-sand", [
        { x: 18, y: 16 }, { x: 19, y: 16 }
      ]),
      ...patch("resource-node.steam.graphite", [
        { x: 13, y: 22 }
      ]),
      ...patch("resource-node.steam.sulfur-crystal", [
        { x: 20, y: 27 }, { x: 20, y: 28 }
      ]),
      ...patch("resource-node.steam.hot-spring-brine", [
        { x: 8, y: 30 }, { x: 8, y: 31 }
      ]),
      ...patch("resource-node.steam.iron-rich-clay", [
        { x: 15, y: 34 }, { x: 16, y: 34 },
        { x: 15, y: 35 }, { x: 16, y: 35 }
      ]),
      ...patch("resource-node.copper-vein", [
        { x: -14, y: 16 }, { x: -13, y: 16 }
      ]),
      ...patch("resource-node.electric.zinc-ore", [
        { x: -6, y: 16 }, { x: -5, y: 16 }
      ]),
      ...patch("resource-node.electric.nickel-ore", [
        { x: -14, y: 23 }
      ]),
      ...patch("resource-node.electric.mica", [
        { x: -7, y: 23 }, { x: -7, y: 24 }
      ]),
      ...patch("resource-node.electric.silver-sand", [
        { x: -14, y: 31 }, { x: -13, y: 31 }
      ]),
      ...patch("resource-node.electric.quartz-crystal", [
        { x: -6, y: 32 }, { x: -5, y: 32 },
        { x: -6, y: 33 }, { x: -5, y: 33 }
      ]),
      ...patch("resource-node.gold-surface", [
        { x: -35, y: 16 }, { x: -34, y: 16 }
      ]),
      ...patch("resource-node.automation.rare-earth-ore", [
        { x: -27, y: 16 }, { x: -26, y: 16 },
        { x: -27, y: 17 }, { x: -26, y: 17 }
      ]),
      ...patch("resource-node.automation.cobalt-ore", [
        { x: -35, y: 24 }
      ]),
      ...patch("resource-node.automation.lithium-brine", [
        { x: -28, y: 24 }, { x: -28, y: 25 }
      ]),
      ...patch("resource-node.automation.optical-crystal", [
        { x: -35, y: 32 }, { x: -35, y: 33 }
      ]),
      ...patch("resource-node.automation.polymer-feedstock", [
        { x: -27, y: 32 }, { x: -26, y: 32 },
        { x: -27, y: 33 }, { x: -26, y: 33 }
      ]),
      ...patch("resource-node.planetary.algae-biomass", [
        { x: -35, y: -20 }, { x: -34, y: -20 }
      ]),
      ...patch("resource-node.planetary.basalt-fiber", [
        { x: -27, y: -20 }, { x: -26, y: -20 }
      ]),
      ...patch("resource-node.planetary.titanium-sand", [
        { x: -35, y: -12 }
      ]),
      ...patch("resource-node.planetary.atmospheric-nitrogen", [
        { x: -28, y: -12 }, { x: -28, y: -11 }
      ]),
      ...patch("resource-node.planetary.saline-water", [
        { x: -35, y: -4 }, { x: -35, y: -3 }
      ]),
      ...patch("resource-node.planetary.microbial-culture", [
        { x: -27, y: -4 }, { x: -26, y: -4 },
        { x: -27, y: -3 }, { x: -26, y: -3 }
      ]),
      ...patch("resource-node.starseed.regolith-simulant", [
        { x: -14, y: -28 }, { x: -13, y: -28 }
      ]),
      ...patch("resource-node.starseed.helium-3", [
        { x: -6, y: -28 }, { x: -5, y: -28 }
      ]),
      ...patch("resource-node.starseed.superconductive-ore", [
        { x: 0, y: -28 }
      ]),
      ...patch("resource-node.starseed.stellar-ice", [
        { x: -14, y: -18 }, { x: -14, y: -17 }
      ]),
      ...patch("resource-node.starseed.vacuum-ceramic-dust", [
        { x: -6, y: -18 }, { x: -6, y: -17 }
      ]),
      ...patch("resource-node.starseed.archive-culture", [
        { x: -1, y: -18 }, { x: 0, y: -18 },
        { x: -1, y: -17 }, { x: 0, y: -17 }
      ])
    ],
    generatedResourceNodeIds: [],
    radialBands: [
      {
        minRadius: 4,
        maxRadius: 7,
        densityModulo: 13,
        resourceNodeIds: [
          "resource-node.forest",
          "resource-node.fireseed.fiber-grass",
          "resource-node.fireseed.river-clay"
        ]
      },
      {
        minRadius: 8,
        maxRadius: 12,
        densityModulo: 17,
        resourceNodeIds: SIX_FIRESEED_NODE_IDS
      },
      {
        minRadius: 13,
        maxRadius: 24,
        densityModulo: 17,
        resourceNodeIds: [
          "resource-node.fireseed.flint",
          "resource-node.fireseed.moss-gel",
          "resource-node.fireseed.salt-crystal",
          ...SIX_FRONTIER_NODE_IDS,
          ...SIX_STEAM_NODE_IDS,
          ...SIX_ELECTRIC_NODE_IDS,
          ...SIX_AUTOMATION_NODE_IDS,
          ...SIX_PLANETARY_NODE_IDS,
          ...SIX_STARSEED_NODE_IDS
        ]
      },
      {
        minRadius: 25,
        maxRadius: 49,
        densityModulo: 23,
        resourceNodeIds: [
          ...SIX_FIRESEED_NODE_IDS,
          ...SIX_FRONTIER_NODE_IDS,
          ...SIX_STEAM_NODE_IDS,
          ...SIX_ELECTRIC_NODE_IDS,
          ...SIX_AUTOMATION_NODE_IDS,
          ...SIX_PLANETARY_NODE_IDS,
          ...SIX_STARSEED_NODE_IDS
        ]
      }
    ]
  };

function patch(
  resourceNodeId: CurrentResourceNodeId,
  positions: readonly { readonly x: number; readonly y: number }[]
) {
  return positions.map((position) => ({ position, resourceNodeId }));
}
