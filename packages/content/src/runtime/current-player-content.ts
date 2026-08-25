import type { CivilizationDefinitionPort } from "@fluxloom/sim";
import { CURRENT_ERA_TRANSITION_GRAPH } from "../civilization/current-era-transitions";
import { FIRESEED_CURRENT_TECHNOLOGY_IDS } from "../eras/fireseed/technology-current-executable";

export const CURRENT_PLAYER_CONTENT_PROFILE_ID =
  "content-profile.mvp.fireseed-frontier-001" as const;
export const CURRENT_PLAYER_CONTENT_VERSION =
  "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening" as const;
export const CURRENT_PLAYER_RULESET_VERSION =
  "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening" as const;
export const CURRENT_PLAYER_WORLD_GENERATION_VERSION = 11 as const;
export const CURRENT_PLAYER_SCENARIO_ID =
  "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100" as const;

export const CURRENT_PLAYER_CIVILIZATION_DEFINITION = Object.freeze({
  contentVersion: CURRENT_PLAYER_CONTENT_VERSION,
  rulesetVersion: CURRENT_PLAYER_RULESET_VERSION,
  worldGenerationVersion: CURRENT_PLAYER_WORLD_GENERATION_VERSION,
  scenarioId: CURRENT_PLAYER_SCENARIO_ID,
  scenarioVersion: 9,
  worldBounds: Object.freeze({
    minX: -50,
    maxX: 49,
    minY: -50,
    maxY: 49
  }),
  initialEraId: "era.fireseed" as const,
  transition: CURRENT_ERA_TRANSITION_GRAPH.primaryTransition,
  advancedTransitions: CURRENT_ERA_TRANSITION_GRAPH.advancedTransitions,
  blockedEraQualifications:
    CURRENT_ERA_TRANSITION_GRAPH.blockedQualifications,
  headquarters: Object.freeze({
    id: "headquarters.mvp.core-01" as const,
    buildingId: "building.hub" as const,
    position: Object.freeze({ x: 0, y: 0 }),
    footprint: Object.freeze([
      Object.freeze({ x: -1, y: -1 }),
      Object.freeze({ x: 0, y: -1 }),
      Object.freeze({ x: 1, y: -1 }),
      Object.freeze({ x: -1, y: 0 }),
      Object.freeze({ x: 0, y: 0 }),
      Object.freeze({ x: 1, y: 0 }),
      Object.freeze({ x: -1, y: 1 }),
      Object.freeze({ x: 0, y: 1 }),
      Object.freeze({ x: 1, y: 1 })
    ]),
    initialLevelId: "headquarters-level.fireseed-core" as const,
    awakenedLevelId: "headquarters-level.fireseed-awakened" as const,
    requiredTechnologyId:
      "technology.fireseed.basic-construction" as const,
    project: Object.freeze({
      projectId:
        "construction-project.headquarters.fireseed-awakening" as const,
      targetId: "supply-target.headquarters.mvp-core-01" as const,
      cost: Object.freeze([
        Object.freeze({ itemId: "item.wood" as const, amount: 1_000 }),
        Object.freeze({
          itemId: "item.fireseed.fiber-grass" as const,
          amount: 1_000
        }),
        Object.freeze({
          itemId: "item.fireseed.river-clay" as const,
          amount: 1_000
        }),
        Object.freeze({
          itemId: "item.fireseed.flint" as const,
          amount: 1_000
        }),
        Object.freeze({
          itemId: "item.fireseed.moss-gel" as const,
          amount: 1_000
        }),
        Object.freeze({
          itemId: "item.fireseed.salt-crystal" as const,
          amount: 1_000
        })
      ]),
      completionTicks: 60
    })
  }),
  settlement: Object.freeze({
    id: "settlement.mvp.outpost-01" as const,
    definitionId: "settlement.mvp.outpost-01" as const,
    position: Object.freeze({ x: 12, y: 8 }),
    footprint: Object.freeze([Object.freeze({ x: 0, y: 0 })]),
    dormantStageId: "settlement-stage.dormant" as const,
    outpostStageId: "settlement-stage.outpost" as const,
    project: Object.freeze({
      projectId:
        "construction-project.settlement.mvp-outpost-01" as const,
      targetId: "supply-target.settlement.mvp-outpost-01" as const,
      cost: Object.freeze([
        Object.freeze({ itemId: "item.wood-plank" as const, amount: 6 })
      ]),
      completionTicks: 60
    }),
    sustainedSupply: Object.freeze({
      targetId: "supply-target.settlement.mvp-outpost-01" as const,
      itemId: "item.wood-plank" as const,
      targetRatePerMinute: 18,
      measurementWindowTicks: 400,
      qualificationTicks: 200,
      graceTicks: 80
    })
  })
} satisfies CivilizationDefinitionPort);

export const CURRENT_PLAYER_TRANSITION_TECHNOLOGY = Object.freeze({
  id: CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.requiredTechnologyId,
  eraId: CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.fromEraId,
  prerequisiteTechnologyIds: Object.freeze([] as const),
  cost: Object.freeze([
    Object.freeze({ itemId: "item.wood" as const, amount: 180 })
  ]),
  grants: Object.freeze({
    capabilityIds: Object.freeze([] as const),
    buildingIds: Object.freeze([] as const),
    recipeIds: Object.freeze([] as const),
    projectIds: Object.freeze([
      CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.project.projectId
    ]),
    objectiveIds: Object.freeze([] as const)
  })
});

export const CURRENT_PLAYER_FRONTIER_ERA_METADATA = Object.freeze({
  fromEraId: CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.fromEraId,
  toEraId: CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.toEraId,
  requiresPlayerConfirmation: true as const
});

export const CURRENT_PLAYER_FRONTIER_FACTS = Object.freeze(
  FIRESEED_CURRENT_TECHNOLOGY_IDS.map((technologyId) => Object.freeze({
    kind: "technology.completed" as const,
    technologyId
  }))
);

export const CURRENT_PLAYER_DECLARED_STABLE_IDS = Object.freeze([
  CURRENT_PLAYER_CONTENT_PROFILE_ID,
  CURRENT_PLAYER_SCENARIO_ID,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.fromEraId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.toEraId,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY.id,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.id,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.initialLevelId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.awakenedLevelId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.project.projectId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.id,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.dormantStageId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.outpostStageId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.project.targetId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.project.projectId,
  ...CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.grantedCapabilityIds,
  ...CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.grantedObjectiveIds
]);
