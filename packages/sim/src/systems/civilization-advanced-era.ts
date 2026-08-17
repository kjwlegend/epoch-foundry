import type {
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationAdvancedEraTransitionSnapshot,
  CivilizationAdvancedEraRequirement,
  CivilizationBlockedEraQualificationDefinition,
  CivilizationBlockedEraQualificationSnapshot
} from "../domain/civilization-definition";
import type { EraId } from "../domain/civilization-types";
import type {
  CivilizationCommandFailureReason,
  CivilizationEvent
} from "../domain/civilization-model";
import type { MutableCivilizationState } from "./civilization-state";

export interface CivilizationAdvancedEraFacts {
  readonly activeEraId: EraId;
  readonly completedTechnologyIds: readonly string[];
  readonly buildingCounts: Readonly<Partial<Record<string, number>>>;
  readonly headquartersDeliveredByItem: Readonly<Record<string, number>>;
}

export function advancedEraTransitionSnapshot(
  definition: CivilizationAdvancedEraTransitionDefinition,
  facts: CivilizationAdvancedEraFacts
): CivilizationAdvancedEraTransitionSnapshot {
  const requirements = requirementSnapshots(definition.automaticFacts, facts);
  return Object.freeze({
    transitionId: definition.transitionId,
    fromEraId: definition.fromEraId,
    toEraId: definition.toEraId,
    activeEraId: facts.activeEraId,
    ready:
      facts.activeEraId === definition.fromEraId &&
      requirements.every(({ satisfied }) => satisfied),
    requirements: Object.freeze(requirements),
    commitGrants: definition.commitGrants
  });
}

export function blockedEraQualificationSnapshot(
  definition: CivilizationBlockedEraQualificationDefinition,
  facts: CivilizationAdvancedEraFacts
): CivilizationBlockedEraQualificationSnapshot {
  const requirements = requirementSnapshots(definition.automaticFacts, facts);
  return Object.freeze({
    transitionId: definition.transitionId,
    fromEraId: definition.fromEraId,
    toEraId: definition.toEraId,
    activeEraId: facts.activeEraId,
    ready:
      facts.activeEraId === definition.fromEraId &&
      requirements.every(({ satisfied }) => satisfied),
    authorizationAvailable: false,
    requirements
  });
}

function requirementSnapshots(
  automaticFacts: readonly CivilizationAdvancedEraRequirement[],
  facts: CivilizationAdvancedEraFacts
) {
  const completedTechnologyIds = new Set(facts.completedTechnologyIds);
  return Object.freeze(automaticFacts.map((requirement) => {
    const currentAmount = requirement.kind === "technology.completed"
      ? Number(completedTechnologyIds.has(requirement.technologyId))
      : requirement.kind === "building.placed"
        ? facts.buildingCounts[requirement.buildingId] ?? 0
        : facts.headquartersDeliveredByItem[requirement.itemId] ?? 0;
    const requiredAmount = requirement.kind === "technology.completed"
      ? 1
      : requirement.kind === "building.placed"
        ? requirement.minimumCount
        : requirement.amount;
    return Object.freeze({
      requirement,
      currentAmount,
      satisfied: currentAmount >= requiredAmount
    });
  }));
}

export function authorizeAdvancedEraTransition(
  state: MutableCivilizationState,
  definition: CivilizationAdvancedEraTransitionDefinition,
  qualification: CivilizationAdvancedEraTransitionSnapshot,
  fromEraId: EraId,
  toEraId: EraId,
  events: CivilizationEvent[]
): { readonly ok: true } | {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
} {
  if (
    fromEraId !== definition.fromEraId ||
    toEraId !== definition.toEraId ||
    qualification.transitionId !== definition.transitionId
  ) {
    return { ok: false, reason: "wrong-era" };
  }
  if (state.activeEraId !== fromEraId) {
    return { ok: false, reason: "era-already-active" };
  }
  if (!qualification.ready) {
    return { ok: false, reason: "era-requirements-not-met" };
  }
  state.activeEraId = toEraId;
  state.readyEraId = null;
  state.grantedCapabilityIds = [...new Set([
    ...state.grantedCapabilityIds,
    ...definition.commitGrants.capabilityIds
  ])].sort() as typeof state.grantedCapabilityIds;
  const grantedContentIds = [...new Set([
    ...definition.commitGrants.buildingIds,
    ...definition.commitGrants.revealedResourceNodeIds,
    ...definition.commitGrants.capabilityIds
  ])].sort();
  events.push(
    { type: "era.transition-authorized", fromEraId, toEraId },
    { type: "era.activated", eraId: toEraId },
    { type: "content.unlocked", grantedContentIds }
  );
  return { ok: true };
}
