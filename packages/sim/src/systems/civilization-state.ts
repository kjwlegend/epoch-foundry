import type {
  CivilizationDefinitionPort,
  CivilizationScenarioInitialization
} from "../domain/civilization-definition";
import { civilizationTransitionTechnologyIds } from "../domain/civilization-definition";
import type {
  CivilizationConstructionState,
  CivilizationState,
  SupplyTargetState
} from "../domain/civilization-model";

export type MutableCivilizationState = {
  -readonly [Key in keyof CivilizationState]: CivilizationState[Key];
};

export function createCivilizationState(
  seed: number,
  definition: CivilizationDefinitionPort,
  initialization?: CivilizationScenarioInitialization
): CivilizationState {
  assertSeed(seed);
  if (initialization && initialization.source !== "controlled-fixture" && initialization.source !== "research-authority") {
    throw new Error("Scenario initialization source is not allowed");
  }
  if (initialization && initialization.scenarioId !== definition.scenarioId) {
    throw new Error("Scenario initialization does not match the definition");
  }
  if (!isWithinBounds(definition.settlement.position, definition.worldBounds) ||
      !isWithinBounds(definition.headquarters.position, definition.worldBounds)) {
    throw new Error("Civilization position is outside the scenario bounds");
  }
  const headquartersItemId = definition.headquarters.project.cost[0]?.itemId;
  if (!headquartersItemId) {
    throw new Error("Headquarters project must define a construction item");
  }
  const technologies = initialization
    ? [...new Set(initialization.completedTechnologyIds)].sort()
    : [];
  const transitionTechnologyIds = new Set(
    civilizationTransitionTechnologyIds(definition)
  );
  if (technologies.some((technologyId) => !transitionTechnologyIds.has(technologyId))) {
    throw new Error("Scenario initialization contains an unknown technology fact");
  }
  return {
    seed,
    tick: 0,
    nextEventId: 1,
    worldBounds: { ...definition.worldBounds },
    activeEraId: definition.initialEraId,
    readyEraId: null,
    completedTechnologyIds: technologies,
    grantedCapabilityIds: [],
    activeObjectiveIds: [],
    headquarters: {
      id: definition.headquarters.id,
      buildingId: definition.headquarters.buildingId,
      position: { ...definition.headquarters.position },
      levelId: definition.headquarters.initialLevelId,
      project: null
    },
    settlement: {
      id: definition.settlement.id,
      definitionId: definition.settlement.definitionId,
      position: { ...definition.settlement.position },
      established: true,
      stageId: definition.settlement.dormantStageId,
      project: null
    },
    supplyTargets: [
      createTarget(definition.headquarters.project.targetId, headquartersItemId),
      createTarget(
        definition.settlement.sustainedSupply.targetId,
        definition.settlement.sustainedSupply.itemId,
        definition.settlement.sustainedSupply
      )
    ]
  };
}

function createTarget(
  targetId: SupplyTargetState["targetId"],
  itemId: SupplyTargetState["itemId"],
  sustained?: CivilizationDefinitionPort["settlement"]["sustainedSupply"]
): SupplyTargetState {
  return {
    targetId,
    itemId,
    phase: "unavailable",
    targetRatePerMinute: sustained?.targetRatePerMinute ?? 0,
    measurementWindowTicks: sustained?.measurementWindowTicks ?? 0,
    qualificationTicksRequired: sustained?.qualificationTicks ?? 0,
    graceTicksAllowed: sustained?.graceTicks ?? 0,
    status: "idle",
    qualifiedTicks: 0,
    graceTicks: 0,
    interruptionReason: "none",
    deliveries: []
  };
}

export function cloneCivilizationState(
  state: CivilizationState
): CivilizationState {
  return {
    ...state,
    worldBounds: { ...state.worldBounds },
    completedTechnologyIds: [...state.completedTechnologyIds],
    grantedCapabilityIds: [...state.grantedCapabilityIds],
    activeObjectiveIds: [...state.activeObjectiveIds],
    headquarters: {
      ...state.headquarters,
      position: { ...state.headquarters.position },
      project: state.headquarters.project
        ? cloneProject(state.headquarters.project)
        : null
    },
    settlement: {
      ...state.settlement,
      position: { ...state.settlement.position },
      project: state.settlement.project
        ? cloneProject(state.settlement.project)
        : null
    },
    supplyTargets: state.supplyTargets.map((target) => ({
      ...target,
      deliveries: target.deliveries.map((delivery) => ({ ...delivery }))
    }))
  };
}

function cloneProject(project: CivilizationConstructionState): CivilizationConstructionState {
  return {
    ...project,
    cost: project.cost.map((stack) => ({ ...stack })),
    contributedItems: project.contributedItems.map((stack) => ({ ...stack }))
  };
}

function assertSeed(seed: number): void {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error("Civilization seed must be a uint32");
  }
}

function isWithinBounds(
  position: { readonly x: number; readonly y: number },
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }
): boolean {
  return position.x >= bounds.minX && position.x <= bounds.maxX &&
    position.y >= bounds.minY && position.y <= bounds.maxY;
}
