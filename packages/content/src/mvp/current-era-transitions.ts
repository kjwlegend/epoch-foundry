import type {
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationBlockedEraQualificationDefinition
} from "@fluxloom/sim";

export const CURRENT_ADVANCED_ERA_TRANSITIONS: readonly CivilizationAdvancedEraTransitionDefinition[] =
  Object.freeze([
    Object.freeze({
      transitionId: "era-transition.frontier-to-steam-v1",
      fromEraId: "era.frontier",
      toEraId: "era.steam",
      automaticFacts: Object.freeze([
        Object.freeze({ kind: "technology.completed", technologyId: "technology.frontier.gather.07-frontier-resource-atlas" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.frontier.build.07-settlement-engineering" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.frontier.research.07-frontier-process-integration" }),
        Object.freeze({ kind: "building.placed", buildingId: "building.frontier.frontier-civic-hall", minimumCount: 1 }),
        Object.freeze({ kind: "headquarters.delivery-total", itemId: "item.frontier.frontier-charter", amount: 1 })
      ]),
      commitGrants: Object.freeze({
        buildingIds: Object.freeze(["building.steam.heavy-extractor"]),
        revealedResourceNodeIds: Object.freeze([
          "resource-node.coal-layer",
          "resource-node.steam.tar-sand"
        ]),
        initialSelectedTechnologyId: "technology.steam.gather.01-coal-seam-mapping",
        capabilityIds: Object.freeze([
          "capability.steam.bootstrap-heavy-extraction"
        ])
      })
    }),
    Object.freeze({
      transitionId: "era-transition.steam-to-electric-v1",
      fromEraId: "era.steam",
      toEraId: "era.electric",
      automaticFacts: Object.freeze([
        Object.freeze({ kind: "technology.completed", technologyId: "technology.steam.gather.07-thermal-resource-coordination" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.steam.build.07-town-power-engineering" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.steam.research.06-steam-mechanisms" }),
        Object.freeze({ kind: "building.placed", buildingId: "building.steam.steam-power-house", minimumCount: 1 }),
        Object.freeze({ kind: "headquarters.delivery-total", itemId: "item.steam.steam-process-manual", amount: 1 })
      ]),
      commitGrants: Object.freeze({
        buildingIds: Object.freeze(["building.electric.conductive-mine"]),
        revealedResourceNodeIds: Object.freeze([
          "resource-node.copper-vein",
          "resource-node.electric.zinc-ore"
        ]),
        initialSelectedTechnologyId: "technology.electric.gather.01-conductive-prospecting",
        capabilityIds: Object.freeze([])
      })
    }),
    Object.freeze({
      transitionId: "era-transition.electric-to-automation-v1",
      fromEraId: "era.electric",
      toEraId: "era.automation",
      automaticFacts: Object.freeze([
        Object.freeze({ kind: "technology.completed", technologyId: "technology.electric.gather.07-electrical-resource-atlas" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.electric.build.07-regional-electrification" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.electric.research.07-electrical-science-integration" }),
        Object.freeze({ kind: "building.placed", buildingId: "building.electric.electrification-hall", minimumCount: 1 }),
        Object.freeze({ kind: "headquarters.cumulative-delivered-at-least", itemId: "item.electric.electrification-charter", amount: 1 })
      ]),
      commitGrants: Object.freeze({
        buildingIds: Object.freeze([]),
        revealedResourceNodeIds: Object.freeze([
          "resource-node.gold-surface",
          "resource-node.automation.rare-earth-ore"
        ]),
        initialSelectedTechnologyId: "technology.automation.gather.01-deep-scanning",
        capabilityIds: Object.freeze([])
      })
    }),
    Object.freeze({
      transitionId: "era-transition.automation-to-planetary-v1",
      fromEraId: "era.automation",
      toEraId: "era.planetary",
      automaticFacts: Object.freeze([
        Object.freeze({ kind: "technology.completed", technologyId: "technology.automation.gather.07-automation-resource-model" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.automation.build.07-unattended-region-engineering" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.automation.research.07-control-science-integration" }),
        Object.freeze({ kind: "building.placed", buildingId: "building.automation.autonomy-command", minimumCount: 1 }),
        Object.freeze({ kind: "headquarters.cumulative-delivered-at-least", itemId: "item.automation.unattended-zone-license", amount: 1 })
      ]),
      commitGrants: Object.freeze({
        buildingIds: Object.freeze([]),
        revealedResourceNodeIds: Object.freeze([
          "resource-node.planetary.algae-biomass",
          "resource-node.planetary.basalt-fiber"
        ]),
        initialSelectedTechnologyId: "technology.planetary.gather.01-remote-survey",
        capabilityIds: Object.freeze([])
      })
    }),
    Object.freeze({
      transitionId: "era-transition.planetary-to-starseed-v1",
      fromEraId: "era.planetary",
      toEraId: "era.starseed",
      automaticFacts: Object.freeze([
        Object.freeze({ kind: "technology.completed", technologyId: "technology.planetary.gather.07-planetary-resource-coordination" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.planetary.build.07-planetary-network-engineering" }),
        Object.freeze({ kind: "technology.completed", technologyId: "technology.planetary.research.07-ecological-systems-integration" }),
        Object.freeze({ kind: "building.placed", buildingId: "building.planetary.orbital-yard", minimumCount: 1 }),
        Object.freeze({ kind: "headquarters.cumulative-delivered-at-least", itemId: "item.planetary.continuity-charter", amount: 1 })
      ]),
      commitGrants: Object.freeze({
        buildingIds: Object.freeze([]),
        revealedResourceNodeIds: Object.freeze([
          "resource-node.starseed.regolith-simulant",
          "resource-node.starseed.helium-3"
        ]),
        initialSelectedTechnologyId: "technology.starseed.gather.01-regolith-harvesting",
        capabilityIds: Object.freeze([])
      })
    })
  ]);

export const CURRENT_BLOCKED_ERA_QUALIFICATIONS: readonly CivilizationBlockedEraQualificationDefinition[] =
  Object.freeze([]);
