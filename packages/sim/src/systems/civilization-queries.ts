import {
  civilizationTransitionTechnologyIds,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type {
  CivilizationRequirementsSnapshot,
  CivilizationConstructionState,
  CivilizationSnapshot,
  CivilizationState,
  CivilizationSupplySnapshot,
  HeadquartersState,
  SettlementState,
  SupplyTargetState
} from "../domain/civilization-model";
import { hasAllEraRequirements } from "./civilization-era";
import { calculateRate, isInWindow, isSupplyQualified } from "./civilization-supply";

export function projectRequirements(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): CivilizationRequirementsSnapshot {
  const requiredTechnologyIds = civilizationTransitionTechnologyIds(definition);
  const completedTechnologyCount = requiredTechnologyIds.filter((technologyId) =>
    state.completedTechnologyIds.includes(technologyId)
  ).length;
  return {
    technologyCompleted: completedTechnologyCount === requiredTechnologyIds.length,
    completedTechnologyCount,
    requiredTechnologyCount: requiredTechnologyIds.length,
    headquartersAwakened:
      state.headquarters.levelId === definition.transition.requiredHeadquartersLevelId,
    settlementOutpost:
      state.settlement.stageId === definition.transition.requiredSettlementStageId,
    supplyQualified: isSupplyQualified(state, definition),
    ready: state.activeEraId === definition.transition.fromEraId &&
      state.readyEraId === definition.transition.toEraId &&
      hasAllEraRequirements(state, definition)
  };
}

export function projectSnapshot(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): CivilizationSnapshot {
  return {
    tick: state.tick,
    seed: state.seed,
    nextEventId: state.nextEventId,
    worldBounds: { ...state.worldBounds },
    activeEraId: state.activeEraId,
    readyEraId: state.readyEraId,
    headquarters: cloneHeadquarters(state.headquarters),
    settlement: cloneSettlement(state.settlement),
    supplyTargets: state.supplyTargets
      .map((target) => projectSupplySnapshot(target, state.tick))
      .sort((first, second) => first.targetId.localeCompare(second.targetId)),
    requirements: projectRequirements(state, definition),
    completedTechnologyIds: [...state.completedTechnologyIds],
    grantedCapabilityIds: [...state.grantedCapabilityIds],
    activeObjectiveIds: [...state.activeObjectiveIds]
  };
}

export function projectSupplySnapshot(
  target: SupplyTargetState,
  tick: number
): CivilizationSupplySnapshot {
  const deliveries = target.deliveries.filter((delivery) =>
    target.measurementWindowTicks === 0 ||
    isInWindow(delivery.tick, tick, target.measurementWindowTicks)
  );
  return {
    targetId: target.targetId,
    itemId: target.itemId,
    phase: target.phase,
    status: target.status,
    currentRatePerMinute: calculateRate(target, tick),
    targetRatePerMinute: target.targetRatePerMinute,
    measurementWindowTicks: target.measurementWindowTicks,
    qualificationTicks: target.qualifiedTicks,
    qualificationTicksRequired: target.qualificationTicksRequired,
    graceTicks: target.graceTicks,
    graceTicksAllowed: target.graceTicksAllowed,
    interruptionReason: target.interruptionReason,
    deliveryCountInWindow: deliveries.reduce((total, delivery) => total + delivery.amount, 0),
    lastDeliveryTick: target.deliveries[target.deliveries.length - 1]?.tick ?? null
  };
}

function cloneHeadquarters(state: HeadquartersState): HeadquartersState {
  return {
    ...state,
    position: { ...state.position },
    project: state.project ? cloneProject(state.project) : null
  };
}

function cloneSettlement(state: SettlementState): SettlementState {
  return {
    ...state,
    position: { ...state.position },
    project: state.project ? cloneProject(state.project) : null
  };
}

function cloneProject(project: CivilizationConstructionState): CivilizationConstructionState {
  return {
    ...project,
    cost: project.cost.map((stack) => ({ ...stack })),
    contributedItems: project.contributedItems.map((stack) => ({ ...stack }))
  };
}
