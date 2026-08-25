import {
  civilizationTransitionTechnologyIds,
  usesTechnologyOnlyEraQualification,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type {
  CivilizationCommandFailureReason,
  CivilizationEvent,
  CivilizationState,
  EraId
} from "../domain/civilization-model";
import { isSupplyQualified } from "./civilization-supply";
import type { MutableCivilizationState } from "./civilization-state";

export interface EraMutationSuccess {
  readonly ok: true;
}

export interface EraMutationFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
}

export type EraMutation = EraMutationSuccess | EraMutationFailure;

export function authorizeEraTransition(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  fromEraId: EraId,
  toEraId: EraId,
  events: CivilizationEvent[]
): EraMutation {
  const transition = definition.transition;
  if (fromEraId !== transition.fromEraId || toEraId !== transition.toEraId) {
    return { ok: false, reason: "wrong-era" };
  }
  if (state.activeEraId !== transition.fromEraId) {
    return { ok: false, reason: "era-already-active" };
  }
  if (!hasAllEraRequirements(state, definition)) {
    return { ok: false, reason: "era-requirements-not-met" };
  }
  state.activeEraId = transition.toEraId;
  state.readyEraId = null;
  state.grantedCapabilityIds = sortedStrings([
    ...state.grantedCapabilityIds,
    ...transition.grantedCapabilityIds
  ]) as typeof state.grantedCapabilityIds;
  state.activeObjectiveIds = sortedStrings([
    ...state.activeObjectiveIds,
    ...transition.grantedObjectiveIds
  ]) as typeof state.activeObjectiveIds;
  events.push(
    { type: "era.transition-authorized", fromEraId, toEraId },
    { type: "era.activated", eraId: toEraId },
    {
      type: "content.unlocked",
      grantedContentIds: sortedStrings([
        ...transition.grantedCapabilityIds,
        ...transition.grantedObjectiveIds
      ])
    }
  );
  return { ok: true };
}

export function refreshEraQualification(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  events: CivilizationEvent[]
): void {
  if (state.activeEraId !== definition.transition.fromEraId) return;
  if (!hasAllEraRequirements(state, definition)) {
    state.readyEraId = null;
    return;
  }
  if (state.readyEraId === definition.transition.toEraId) return;
  state.readyEraId = definition.transition.toEraId;
  events.push({ type: "era.qualified", eraId: definition.transition.toEraId });
}

export function hasAllEraRequirements(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): boolean {
  const transition = definition.transition;
  const technologiesCompleted = civilizationTransitionTechnologyIds(definition)
    .every((technologyId) => state.completedTechnologyIds.includes(technologyId));
  if (usesTechnologyOnlyEraQualification(definition)) {
    return technologiesCompleted;
  }
  return technologiesCompleted &&
    state.headquarters.levelId === transition.requiredHeadquartersLevelId &&
    state.settlement.stageId === transition.requiredSettlementStageId &&
    isSupplyQualified(state, definition);
}

function sortedStrings(values: readonly string[]): string[] {
  return [...new Set(values)].sort((first, second) => first.localeCompare(second));
}
