import type {
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationBlockedEraQualificationDefinition,
  CivilizationEraTransitionDefinition
} from "@fluxloom/sim";
import type { EraTransitionSlice } from "../catalog/era-content-slice";
import {
  CURRENT_ERA_IDS,
  CURRENT_ERA_REGISTRY,
  type EraRegistry
} from "../catalog/era-registry";
import { FIRESEED_CURRENT_TECHNOLOGY_IDS } from "../eras/fireseed/technology-current-executable";

export interface CurrentEraTransitionGraph {
  readonly eraRegistry: EraRegistry;
  readonly transitions: readonly EraTransitionSlice[];
  readonly primaryTransition: CivilizationEraTransitionDefinition;
  readonly advancedTransitions: readonly CivilizationAdvancedEraTransitionDefinition[];
  readonly blockedQualifications: readonly CivilizationBlockedEraQualificationDefinition[];
  readonly getByFromEraId: (eraId: string) => EraTransitionSlice | null;
}

const PRIMARY_TRANSITION = Object.freeze({
  fromEraId: "era.fireseed",
  toEraId: "era.frontier",
  requiredTechnologyId: "technology.fireseed.basic-construction",
  requiredTechnologyIds: FIRESEED_CURRENT_TECHNOLOGY_IDS,
  requiredHeadquartersLevelId: "headquarters-level.fireseed-awakened",
  requiredSettlementStageId: "settlement-stage.outpost",
  sustainedSupplyTargetId: "supply-target.settlement.mvp-outpost-01",
  grantedCapabilityIds: Object.freeze([
    "capability.frontier.outpost-operations"
  ]),
  grantedObjectiveIds: Object.freeze([
    "objective.frontier.maintain-outpost"
  ])
} satisfies CivilizationEraTransitionDefinition);

const ADVANCED_TRANSITIONS = Object.freeze([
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
] as const satisfies readonly CivilizationAdvancedEraTransitionDefinition[]);

const BLOCKED_QUALIFICATIONS = Object.freeze(
  [] as const satisfies readonly CivilizationBlockedEraQualificationDefinition[]
);

function createCurrentEraTransitionGraph(): CurrentEraTransitionGraph {
  const transitions = Object.freeze([
    Object.freeze({
      contract: "civilization-primary",
      definition: PRIMARY_TRANSITION
    }),
    ...ADVANCED_TRANSITIONS.map((definition) => Object.freeze({
      contract: "civilization-advanced" as const,
      definition
    }))
  ] satisfies readonly EraTransitionSlice[]);

  if (transitions.length !== CURRENT_ERA_IDS.length - 1) {
    throw new Error("Current era transition graph is incomplete");
  }
  const byFromEraId = new Map<string, EraTransitionSlice>();
  for (const [index, transition] of transitions.entries()) {
    const expectedFromEraId = CURRENT_ERA_IDS[index];
    const expectedToEraId = CURRENT_ERA_IDS[index + 1];
    if (
      transition.definition.fromEraId !== expectedFromEraId ||
      transition.definition.toEraId !== expectedToEraId ||
      (index === 0) !== (transition.contract === "civilization-primary")
    ) {
      throw new Error(
        `Current era transition graph is inconsistent at index ${index}`
      );
    }
    if (byFromEraId.has(transition.definition.fromEraId)) {
      throw new Error(
        `Current era transition graph duplicates ${transition.definition.fromEraId}`
      );
    }
    byFromEraId.set(transition.definition.fromEraId, transition);
  }

  return Object.freeze({
    eraRegistry: CURRENT_ERA_REGISTRY,
    transitions,
    primaryTransition: PRIMARY_TRANSITION,
    advancedTransitions: ADVANCED_TRANSITIONS,
    blockedQualifications: BLOCKED_QUALIFICATIONS,
    getByFromEraId: (eraId: string) => byFromEraId.get(eraId) ?? null
  });
}

/** Complete six-hop graph projected from the seven-era registry. */
export const CURRENT_ERA_TRANSITION_GRAPH =
  createCurrentEraTransitionGraph();

/** Compatibility projection for the existing MVP definition contract. */
export const CURRENT_FIRESEED_TO_FRONTIER_TRANSITION =
  CURRENT_ERA_TRANSITION_GRAPH.primaryTransition;

/** Compatibility projection for existing advanced-era consumers. */
export const CURRENT_ADVANCED_ERA_TRANSITIONS =
  CURRENT_ERA_TRANSITION_GRAPH.advancedTransitions;

export const CURRENT_BLOCKED_ERA_QUALIFICATIONS =
  CURRENT_ERA_TRANSITION_GRAPH.blockedQualifications;

export const CURRENT_ERA_TRANSITIONS =
  CURRENT_ERA_TRANSITION_GRAPH.transitions;

export function currentEraTransitionFrom(
  eraId: string
): EraTransitionSlice | null {
  return CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(eraId);
}
