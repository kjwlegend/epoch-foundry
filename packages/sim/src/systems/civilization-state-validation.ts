import {
  civilizationEraChain,
  civilizationTransitionTechnologyIds,
  usesTechnologyOnlyEraQualification,
  type CivilizationDefinitionPort
} from "../domain/civilization-definition";
import type { CivilizationState, CivilizationConstructionState } from "../domain/civilization-model";
import { validateCivilizationDefinition } from "./civilization-definition-validation";
import { hasAllEraRequirements } from "./civilization-era";
import { calculateRate, normalizeSupplyTarget } from "./civilization-supply";
import { cloneCivilizationState } from "./civilization-state";

declare const validatedCivilizationStateBrand: unique symbol;
export type ValidatedCivilizationState = CivilizationState & {
  readonly [validatedCivilizationStateBrand]: true;
};
const validatedStates = new WeakSet<object>();
const validatedDefinitions = new WeakMap<object, CivilizationDefinitionPort>();

export function validateCivilizationState(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): ValidatedCivilizationState {
  validateCivilizationDefinition(definition);
  const cloned = cloneCivilizationState(state);
  const validated: CivilizationState = {
    ...cloned,
    supplyTargets: cloned.supplyTargets.map((target) =>
      normalizeSupplyTarget(target, cloned.tick)
    )
  };
  if (!Number.isSafeInteger(validated.seed) || validated.seed < 0 || validated.seed > 0xffff_ffff ||
      !Number.isSafeInteger(validated.tick) || validated.tick < 0 ||
      !Number.isSafeInteger(validated.nextEventId) || validated.nextEventId <= 0) {
    throw new Error("Civilization state counters are invalid");
  }
  if (validated.worldBounds.minX !== definition.worldBounds.minX || validated.worldBounds.maxX !== definition.worldBounds.maxX ||
      validated.worldBounds.minY !== definition.worldBounds.minY || validated.worldBounds.maxY !== definition.worldBounds.maxY) {
    throw new Error("Civilization state bounds do not match definition");
  }
  const validEraIds = new Set(civilizationEraChain(definition));
  if (!validEraIds.has(validated.activeEraId)) {
    throw new Error("Civilization active era is invalid");
  }
  if (validated.headquarters.id !== definition.headquarters.id || validated.headquarters.buildingId !== definition.headquarters.buildingId ||
      validated.headquarters.position.x !== definition.headquarters.position.x || validated.headquarters.position.y !== definition.headquarters.position.y) {
    throw new Error("Civilization HQ state does not match definition");
  }
  if (validated.settlement.id !== definition.settlement.id || validated.settlement.definitionId !== definition.settlement.definitionId ||
      validated.settlement.position.x !== definition.settlement.position.x || validated.settlement.position.y !== definition.settlement.position.y ||
      validated.settlement.established !== true ||
      (validated.settlement.stageId !== definition.settlement.dormantStageId && validated.settlement.stageId !== definition.settlement.outpostStageId)) {
    throw new Error("Civilization settlement state does not match definition");
  }
  validateProject(validated.headquarters.project, definition.headquarters.project);
  validateProject(validated.settlement.project, definition.settlement.project);
  if (validated.headquarters.levelId === definition.headquarters.awakenedLevelId && validated.headquarters.project?.status !== "completed") throw new Error("Awakened HQ state is incomplete");
  if (validated.headquarters.levelId === definition.headquarters.initialLevelId && validated.headquarters.project?.status === "completed") throw new Error("HQ level and project disagree");
  if (validated.headquarters.levelId !== definition.headquarters.initialLevelId && validated.headquarters.levelId !== definition.headquarters.awakenedLevelId) throw new Error("Civilization HQ level is invalid");
  if (validated.settlement.stageId === definition.settlement.outpostStageId && validated.settlement.project?.status !== "completed") throw new Error("Outpost state is incomplete");
  if (validated.settlement.stageId === definition.settlement.dormantStageId && validated.settlement.project?.status === "completed") throw new Error("Settlement stage and project disagree");
  const transitionTechnologyIds = new Set(
    civilizationTransitionTechnologyIds(definition)
  );
  if (validated.completedTechnologyIds.some((id) => !transitionTechnologyIds.has(id)) || new Set(validated.completedTechnologyIds).size !== validated.completedTechnologyIds.length) throw new Error("Civilization technology facts are invalid");
  if (validated.headquarters.project !== null && !validated.completedTechnologyIds.includes(definition.headquarters.requiredTechnologyId)) {
    throw new Error("Headquarters project lacks its required technology fact");
  }
  if (validated.settlement.project !== null &&
      (validated.headquarters.levelId !== definition.headquarters.awakenedLevelId || validated.headquarters.project?.status !== "completed")) {
    throw new Error("Settlement project lacks the completed headquarters prerequisite");
  }
  validateTargets(validated, definition);
  validateEraReadinessAndGrants(validated, definition);
  validatedStates.add(validated);
  validatedDefinitions.set(validated, definition);
  deepFreeze(validated);
  return validated as ValidatedCivilizationState;
}

export function isValidatedCivilizationState(
  state: CivilizationState,
  definition?: CivilizationDefinitionPort
): state is ValidatedCivilizationState {
  return validatedStates.has(state) &&
    (definition === undefined || validatedDefinitions.get(state) === definition);
}

function validateProject(
  project: CivilizationConstructionState | null,
  definition: CivilizationDefinitionPort["headquarters"]["project"]
): void {
  if (!project) return;
  if (project.projectId !== definition.projectId || project.targetId !== definition.targetId ||
      !Number.isSafeInteger(project.completionTicks) || project.completionTicks !== definition.completionTicks ||
      project.cost.length !== definition.cost.length ||
      project.cost.some((stack, index) => stack.itemId !== definition.cost[index]?.itemId || stack.amount !== definition.cost[index]?.amount)) {
    throw new Error("Civilization project reference is invalid");
  }
  if (project.cost.length === 0 || new Set(project.cost.map((stack) => stack.itemId)).size !== project.cost.length ||
      project.cost.some((stack) => !Number.isSafeInteger(stack.amount) || stack.amount <= 0)) throw new Error("Civilization project cost is invalid");
  const costItemIds = new Set(project.cost.map((stack) => stack.itemId));
  const contributionItemIds = new Set(project.contributedItems.map((stack) => stack.itemId));
  if (contributionItemIds.size !== project.contributedItems.length ||
      contributionItemIds.size !== costItemIds.size ||
      [...costItemIds].some((itemId) => !contributionItemIds.has(itemId)) ||
      project.contributedItems.some((stack) => !Number.isSafeInteger(stack.amount) || stack.amount < 0 ||
        project.cost.find((cost) => cost.itemId === stack.itemId) === undefined ||
        stack.amount > (project.cost.find((cost) => cost.itemId === stack.itemId)?.amount ?? 0))) throw new Error("Civilization project contribution is invalid");
  if (!Number.isSafeInteger(project.progressTicks) || project.progressTicks < 0 || project.progressTicks > project.completionTicks) throw new Error("Civilization project progress is invalid");
  const funded = project.cost.every((cost) => project.contributedItems.find((item) => item.itemId === cost.itemId)?.amount === cost.amount);
  if (project.status !== "authorized" && project.status !== "waiting-materials" && project.status !== "constructing" && project.status !== "paused" && project.status !== "completed") throw new Error("Civilization project status is invalid");
  if (project.status === "authorized" || project.status === "paused") throw new Error("Civilization project status is not reachable in this ruleset");
  if (project.status === "completed" && (!funded || project.progressTicks !== project.completionTicks)) throw new Error("Completed project is not funded");
  if (project.status === "constructing" && (!funded || project.progressTicks >= project.completionTicks)) throw new Error("Constructing project is invalid");
  if (project.status === "waiting-materials" && (funded || project.progressTicks !== 0)) throw new Error("Waiting project is invalid");
}

function validateTargets(state: CivilizationState, definition: CivilizationDefinitionPort): void {
  const expected = [definition.headquarters.project.targetId, definition.settlement.sustainedSupply.targetId].sort();
  const actual = state.supplyTargets.map((target) => target.targetId).sort();
  if (expected.length !== actual.length || expected.some((id, index) => id !== actual[index])) throw new Error("Civilization target set is invalid");
  for (const target of state.supplyTargets) {
    if (target.phase !== "unavailable" && target.phase !== "construction" && target.phase !== "sustained") throw new Error("Civilization target phase is invalid");
    if (target.status !== "idle" && target.status !== "qualifying" && target.status !== "qualified" && target.status !== "grace" && target.status !== "paused" && target.status !== "restored") throw new Error("Civilization supply status is invalid");
    if (target.interruptionReason !== "none" && target.interruptionReason !== "below-target-rate" && target.interruptionReason !== "grace-expired") throw new Error("Civilization supply interruption is invalid");
    if (!Number.isSafeInteger(target.targetRatePerMinute) || target.targetRatePerMinute < 0 ||
        !Number.isSafeInteger(target.measurementWindowTicks) || target.measurementWindowTicks < 0 ||
        !Number.isSafeInteger(target.qualificationTicksRequired) || target.qualificationTicksRequired < 0 ||
        !Number.isSafeInteger(target.graceTicksAllowed) || target.graceTicksAllowed < 0 ||
        !Number.isSafeInteger(target.qualifiedTicks) || target.qualifiedTicks < 0 ||
        !Number.isSafeInteger(target.graceTicks) || target.graceTicks < 0 ||
        target.qualifiedTicks > target.qualificationTicksRequired ||
        target.graceTicks > target.graceTicksAllowed + 1) throw new Error("Civilization supply counters are invalid");
    if (target.phase !== "sustained" && (target.deliveries.length !== 0 || target.status !== "idle" || target.qualifiedTicks !== 0 || target.graceTicks !== 0)) throw new Error("Construction target contains sustained state");
    if (target.deliveries.some((delivery) => delivery.itemId !== target.itemId || !Number.isSafeInteger(delivery.tick) || delivery.tick < 0 || delivery.tick > state.tick || !Number.isSafeInteger(delivery.amount) || delivery.amount <= 0)) throw new Error("Civilization delivery history is invalid");
    const currentRate = calculateRate(target, state.tick);
    if (target.status === "idle" && (target.qualifiedTicks !== 0 || target.graceTicks !== 0 || target.interruptionReason !== "none" || target.deliveries.length !== 0)) throw new Error("Idle supply state has progress");
    if (target.status === "qualifying" && (target.qualifiedTicks >= target.qualificationTicksRequired || target.graceTicks !== 0 || (currentRate < target.targetRatePerMinute && target.interruptionReason !== "below-target-rate") || (currentRate >= target.targetRatePerMinute && target.interruptionReason !== "none"))) throw new Error("Qualifying supply state is inconsistent");
    if (target.status === "qualified" && (target.qualifiedTicks < target.qualificationTicksRequired || target.graceTicks !== 0 || target.interruptionReason !== "none" || currentRate < target.targetRatePerMinute)) throw new Error("Qualified supply state is inconsistent");
    if (target.status === "grace" && (target.qualifiedTicks <= 0 || target.graceTicks < 1 || target.graceTicks > target.graceTicksAllowed || target.interruptionReason !== "below-target-rate" || (currentRate >= target.targetRatePerMinute && !target.deliveries.some((delivery) => delivery.tick === state.tick)))) throw new Error("Grace supply state is inconsistent");
    if (target.status === "paused" && (target.qualifiedTicks <= 0 || target.graceTicks !== target.graceTicksAllowed + 1 || target.interruptionReason !== "grace-expired" || (currentRate >= target.targetRatePerMinute && !target.deliveries.some((delivery) => delivery.tick === state.tick)))) throw new Error("Paused supply state is inconsistent");
    if (target.status === "restored" && (target.qualifiedTicks <= 0 || target.graceTicks !== 0 || target.interruptionReason !== "none" || currentRate < target.targetRatePerMinute)) throw new Error("Restored supply state is inconsistent");
  }
  const settlementTarget = state.supplyTargets.find((target) => target.targetId === definition.settlement.sustainedSupply.targetId);
  if (!settlementTarget) throw new Error("Missing sustained target");
  const expectedHeadquartersPhase = state.headquarters.project === null ? "unavailable" : "construction";
  if (headquartersTargetPhase(state, definition) !== expectedHeadquartersPhase) throw new Error("Headquarters supply phase and project disagree");
  const expectedSettlementPhase = state.settlement.project === null
    ? "unavailable"
    : state.settlement.project.status === "completed"
      ? "sustained"
      : "construction";
  if (settlementTarget.phase !== expectedSettlementPhase) throw new Error("Settlement supply phase and project disagree");
  const headquartersTarget = state.supplyTargets.find((target) => target.targetId === definition.headquarters.project.targetId);
  const headquartersItemId = definition.headquarters.project.cost[0]?.itemId;
  if (!headquartersTarget || !headquartersItemId || headquartersTarget.itemId !== headquartersItemId ||
      headquartersTarget.targetRatePerMinute !== 0 || headquartersTarget.measurementWindowTicks !== 0 ||
      headquartersTarget.qualificationTicksRequired !== 0 || headquartersTarget.graceTicksAllowed !== 0) {
    throw new Error("Civilization headquarters target contract is invalid");
  }
  if (settlementTarget.itemId !== definition.settlement.sustainedSupply.itemId ||
      settlementTarget.targetRatePerMinute !== definition.settlement.sustainedSupply.targetRatePerMinute ||
      settlementTarget.measurementWindowTicks !== definition.settlement.sustainedSupply.measurementWindowTicks ||
      settlementTarget.qualificationTicksRequired !== definition.settlement.sustainedSupply.qualificationTicks ||
      settlementTarget.graceTicksAllowed !== definition.settlement.sustainedSupply.graceTicks) {
    throw new Error("Civilization sustained target contract is invalid");
  }
}

function headquartersTargetPhase(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): "unavailable" | "construction" {
  const target = state.supplyTargets.find((candidate) => candidate.targetId === definition.headquarters.project.targetId);
  if (!target) throw new Error("Missing headquarters target");
  if (target.phase === "sustained") throw new Error("Headquarters target cannot enter sustained phase");
  return target.phase;
}

function validateEraReadinessAndGrants(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): void {
  const transition = definition.transition;
  const currentFacts = hasAllEraRequirements(state, definition);
  if (state.activeEraId === transition.fromEraId) {
    if (state.grantedCapabilityIds.length !== 0 || state.activeObjectiveIds.length !== 0) throw new Error("Fireseed state cannot contain Frontier grants");
    if (state.readyEraId !== null && state.readyEraId !== transition.toEraId) throw new Error("Fireseed ready era is invalid");
    if ((state.readyEraId === transition.toEraId) !== currentFacts) throw new Error("Fireseed ready era does not match current transition facts");
    return;
  }
  if (state.readyEraId !== null) throw new Error("Activated era state cannot remain ready");
  const reachedAdvancedCapabilities = (definition.advancedTransitions ?? [])
    .slice(0, reachedAdvancedTransitionCount(state.activeEraId, definition))
    .flatMap(({ commitGrants }) => commitGrants.capabilityIds);
  if (!sameIds(
        state.grantedCapabilityIds,
        [...transition.grantedCapabilityIds, ...reachedAdvancedCapabilities]
      ) || !sameIds(state.activeObjectiveIds, transition.grantedObjectiveIds)) {
    throw new Error("Activated era grants do not match definition");
  }
  if (!civilizationTransitionTechnologyIds(definition).every((technologyId) =>
        state.completedTechnologyIds.includes(technologyId)
      )) {
    throw new Error("Frontier irreversible facts are incomplete");
  }
  if (usesTechnologyOnlyEraQualification(definition)) return;
  if (state.headquarters.levelId !== transition.requiredHeadquartersLevelId ||
      state.headquarters.project?.status !== "completed" ||
      state.settlement.stageId !== transition.requiredSettlementStageId ||
      state.settlement.project?.status !== "completed") {
    throw new Error("Frontier irreversible facts are incomplete");
  }
  const settlementTarget = state.supplyTargets.find((target) => target.targetId === transition.sustainedSupplyTargetId);
  if (!settlementTarget || settlementTarget.qualifiedTicks < definition.settlement.sustainedSupply.qualificationTicks) {
    throw new Error("Frontier supply qualification history is incomplete");
  }
}

function reachedAdvancedTransitionCount(
  activeEraId: string,
  definition: CivilizationDefinitionPort
): number {
  if (activeEraId === definition.transition.toEraId) return 0;
  const index = (definition.advancedTransitions ?? []).findIndex(
    ({ toEraId }) => toEraId === activeEraId
  );
  if (index < 0) throw new Error("Civilization active era is outside the advanced chain");
  return index + 1;
}

function sameIds(actual: readonly string[], expected: readonly string[]): boolean {
  return actual.length === expected.length && new Set(actual).size === actual.length && expected.every((id) => actual.includes(id));
}

function deepFreeze(value: object): void {
  for (const nested of Object.values(value)) {
    if (nested && typeof nested === "object" && !Object.isFrozen(nested)) deepFreeze(nested);
  }
  Object.freeze(value);
}
