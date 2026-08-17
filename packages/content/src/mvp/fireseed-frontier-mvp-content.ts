import type { CivilizationDefinitionPort } from "@fluxloom/sim";
import {
  CURRENT_ADVANCED_ERA_TRANSITIONS,
  CURRENT_BLOCKED_ERA_QUALIFICATIONS
} from "./current-era-transitions";

export const MVP_CONTENT_PROFILE_ID =
  "content-profile.mvp.fireseed-frontier-001" as const;
export const MVP_CONTENT_VERSION =
  "materials.8.3.0-fireseed-frontier-steam-electric-automation-planetary-starseed-fireseed-tech-costs" as const;
export const MVP_RULESET_VERSION =
  "materials.8.3.0-fireseed-frontier-steam-electric-automation-planetary-starseed-fireseed-tech-costs" as const;
export const MVP_WORLD_GENERATION_VERSION = 11 as const;
export const MVP_SCENARIO_ID =
  "scenario.mvp.fireseed-frontier-steam-electric-automation-planetary-starseed-100x100" as const;

export const MVP_CIVILIZATION_DEFINITION = Object.freeze({
  contentVersion: MVP_CONTENT_VERSION,
  rulesetVersion: MVP_RULESET_VERSION,
  worldGenerationVersion: MVP_WORLD_GENERATION_VERSION,
  scenarioId: MVP_SCENARIO_ID,
  scenarioVersion: 9,
  worldBounds: Object.freeze({
    minX: -50,
    maxX: 49,
    minY: -50,
    maxY: 49
  }),
  initialEraId: "era.fireseed" as const,
  transition: Object.freeze({
    fromEraId: "era.fireseed" as const,
    toEraId: "era.frontier" as const,
    requiredTechnologyId:
      "technology.fireseed.basic-construction" as const,
    requiredHeadquartersLevelId:
      "headquarters-level.fireseed-awakened" as const,
    requiredSettlementStageId:
      "settlement-stage.outpost" as const,
    sustainedSupplyTargetId:
      "supply-target.settlement.mvp-outpost-01" as const,
    grantedCapabilityIds: Object.freeze([
      "capability.frontier.outpost-operations" as const
    ]),
    grantedObjectiveIds: Object.freeze([
      "objective.frontier.maintain-outpost" as const
    ])
  }),
  advancedTransitions: CURRENT_ADVANCED_ERA_TRANSITIONS,
  blockedEraQualifications: CURRENT_BLOCKED_ERA_QUALIFICATIONS,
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
        Object.freeze({ itemId: "item.wood-plank" as const, amount: 4 })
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

export const MVP_TECHNOLOGY = Object.freeze({
  id: MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId,
  eraId: MVP_CIVILIZATION_DEFINITION.transition.fromEraId,
  prerequisiteTechnologyIds: Object.freeze([] as const),
  cost: Object.freeze([
    Object.freeze({ itemId: "item.wood" as const, amount: 180 })
  ]),
  grants: Object.freeze({
    capabilityIds: Object.freeze([] as const),
    buildingIds: Object.freeze([] as const),
    recipeIds: Object.freeze([] as const),
    projectIds: Object.freeze([
      MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId
    ]),
    objectiveIds: Object.freeze([] as const)
  })
});

export const MVP_FRONTIER_ERA_METADATA = Object.freeze({
  fromEraId: MVP_CIVILIZATION_DEFINITION.transition.fromEraId,
  toEraId: MVP_CIVILIZATION_DEFINITION.transition.toEraId,
  requiresPlayerConfirmation: true as const
});

export const MVP_FRONTIER_FACTS = Object.freeze([
  Object.freeze({
    kind: "technology.completed" as const,
    technologyId:
      MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId
  }),
  Object.freeze({
    kind: "headquarters.awakened" as const,
    levelId:
      MVP_CIVILIZATION_DEFINITION.transition.requiredHeadquartersLevelId
  }),
  Object.freeze({
    kind: "settlement.outpost" as const,
    stageId:
      MVP_CIVILIZATION_DEFINITION.transition.requiredSettlementStageId
  }),
  Object.freeze({
    kind: "supply.qualified" as const,
    targetId:
      MVP_CIVILIZATION_DEFINITION.transition.sustainedSupplyTargetId,
    targetRatePerMinute:
      MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply
        .targetRatePerMinute,
    measurementWindowTicks:
      MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply
        .measurementWindowTicks,
    qualificationTicks:
      MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply
        .qualificationTicks,
    graceTicks:
      MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.graceTicks
  })
] as const);

export const MVP_DECLARED_STABLE_IDS = Object.freeze([
  MVP_CONTENT_PROFILE_ID,
  MVP_SCENARIO_ID,
  MVP_CIVILIZATION_DEFINITION.transition.fromEraId,
  MVP_CIVILIZATION_DEFINITION.transition.toEraId,
  MVP_TECHNOLOGY.id,
  MVP_CIVILIZATION_DEFINITION.headquarters.id,
  MVP_CIVILIZATION_DEFINITION.headquarters.initialLevelId,
  MVP_CIVILIZATION_DEFINITION.headquarters.awakenedLevelId,
  MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId,
  MVP_CIVILIZATION_DEFINITION.settlement.id,
  MVP_CIVILIZATION_DEFINITION.settlement.dormantStageId,
  MVP_CIVILIZATION_DEFINITION.settlement.outpostStageId,
  MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId,
  MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId,
  MVP_CIVILIZATION_DEFINITION.settlement.project.projectId,
  ...MVP_CIVILIZATION_DEFINITION.transition.grantedCapabilityIds,
  ...MVP_CIVILIZATION_DEFINITION.transition.grantedObjectiveIds
]);
