import { isValidDomainEvent, type BuildingCounts, type BuildingState, type DeliveredByItem, type DeliveryRecord, type DomainEvent, type ItemId, type SimulationContent } from "../domain/simulation-model";
import type { CivilizationEvent, CivilizationEventEnvelope, CivilizationState } from "../domain/civilization-model";
import type { BuildingRuntimeState, ProgressionRuntimeState } from "../domain/runtime-state";
import { cloneBuilding } from "../domain/building-state";
import { cloneCivilizationState, type MutableCivilizationState } from "./civilization-state";
import { validateCivilizationState } from "./civilization-state-validation";
import type { TransportDeliveryCandidate } from "../domain/civilization-logistics-bridge-contract";
import { cloneBridgeDeliveryDiagnostic, type BridgeDeliveryDiagnostic } from "../domain/civilization-bridge-delivery";
import type { CivilizationLogisticsBridgeComposition, ObjectiveTechnologyMappingPort } from "../domain/civilization-logistics-bridge-composition";
import type { CompiledSimulationContent } from "../domain/simulation-content";
import { comparePositions, positionKey } from "../world/world-query";
import { planExtractionStage } from "./extraction-stage-planning";
import { cloneSimulationProgression, cloneSimulationRuntime, runSimulationStep } from "./simulation-step";
import { createTransportTopology } from "./transport-system";
import type { TechnologyRateModifiers } from "../domain/technology-model";
import {
  BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
  effectiveBeltProgressPerTick
} from "../domain/technology-rate-effects";
import {
  expandAggregateHubPhysicalEndpoints,
  orderedBridgePhysicalEndpoints,
  physicalBuildingAt
} from "./bridge-physical-endpoints";
import { createCivilizationBridgeDraft, applyCandidateToDraft, isValidBridgeDeliveryDiagnostic, validateCivilizationBridgeDraft } from "./civilization-bridge-draft";
import { commitCivilizationEvents } from "./civilization-bridge-transaction";
import { advanceConstruction } from "./civilization-construction";
import { advanceSupply } from "./civilization-supply";
import { refreshEraQualification } from "./civilization-era";
import { projectCompletedObjectivesToTechnology } from "../domain/civilization-research-projection";
import { validateSave } from "../persistence/save-validation";
import { CURRENT_SAVE_SCHEMA_VERSION } from "../persistence/save-schema";
import { validateCivilizationEventEnvelopes } from "./civilization-bridge-transaction";
export interface SimulationTickDraft {
  readonly buildings: Map<string, BuildingState>;
  readonly buildingRuntime: Map<string, BuildingRuntimeState>;
  readonly progression: ProgressionRuntimeState;
  delivered: number;
  deliveredByItem: Record<string, number>;
  nextItemId: number;
  deliveryRecords: DeliveryRecord[];
  readonly domainEvents: DomainEvent[];
  civilizationState: MutableCivilizationState | null;
  civilizationEvents: CivilizationEventEnvelope[];
  diagnostics: BridgeDeliveryDiagnostic[];
}
export function createSimulationTickDraft(
  buildings: ReadonlyMap<string, BuildingState>,
  buildingRuntime: ReadonlyMap<string, BuildingRuntimeState>,
  progression: ProgressionRuntimeState,
  delivered: number,
  deliveredByItem: DeliveredByItem,
  nextItemId: number,
  deliveryRecords: readonly DeliveryRecord[],
  civilizationState: CivilizationState | null
): SimulationTickDraft {
  return {
    buildings: new Map([...buildings.entries()].map(([key, building]) => [key, cloneBuilding(building)])),
    buildingRuntime: new Map([...buildingRuntime.entries()].map(([key, runtime]) => [key, cloneSimulationRuntime(runtime)])),
    progression: cloneSimulationProgression(progression),
    delivered,
    deliveredByItem: { ...deliveredByItem },
    nextItemId,
    deliveryRecords: deliveryRecords.map((record) => ({ ...record })),
    domainEvents: [],
    civilizationState: civilizationState ? cloneCivilizationState(civilizationState) as MutableCivilizationState : null,
    civilizationEvents: [],
    diagnostics: []
  };
}
export interface SimulationTickTransactionInput {
  readonly seed: number;
  readonly tick: number;
  readonly content: SimulationContent;
  readonly compiledContent: CompiledSimulationContent;
  readonly buildings: ReadonlyMap<string, BuildingState>;
  readonly buildingRuntime: ReadonlyMap<string, BuildingRuntimeState>;
  readonly progression: ProgressionRuntimeState;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly deliveryRecords: readonly DeliveryRecord[];
  readonly buildingCounts: BuildingCounts;
  readonly bridgeComposition: CivilizationLogisticsBridgeComposition | null;
  readonly objectiveTechnologyMapping: ObjectiveTechnologyMappingPort;
  readonly technologyRateModifiers?: TechnologyRateModifiers;
  readonly civilizationState: CivilizationState | null;
  /** Books a physically accepted HQ item into the authoritative stockpile. */
  readonly receiveHeadquartersInbound?: (delivery: {
    readonly itemId: ItemId;
    readonly itemInstanceId: number;
  }) => void;
  /** Test-only invariant injection; this module is not root-exported. */
  readonly forceValidationFailure?: boolean;
  /** Test-only corruption hook for the production transaction seam. */
  readonly afterDraft?: (draft: SimulationTickDraft) => void;
}

export interface SimulationTickTransactionResult {
  readonly draft: SimulationTickDraft;
  readonly commitPlan: SimulationTickCommitPlan;
  readonly civilizationState: MutableCivilizationState | null;
  readonly civilizationEvents: readonly CivilizationEventEnvelope[];
  readonly diagnostics: readonly BridgeDeliveryDiagnostic[];
}

export interface SimulationTickCommitPlan {
  readonly buildings: readonly { readonly target: BuildingState; readonly next: BuildingState }[];
  readonly buildingRuntime: readonly { readonly target: BuildingRuntimeState; readonly next: BuildingRuntimeState }[];
}

export function runSimulationTickTransaction(
  input: SimulationTickTransactionInput
): SimulationTickTransactionResult {
  const draft = createSimulationTickDraft(
    input.buildings,
    input.buildingRuntime,
    input.progression,
    input.delivered,
    input.deliveredByItem,
    input.nextItemId,
    input.deliveryRecords,
    input.civilizationState
  );
  const orderedBuildings = [...draft.buildings.values()].sort((first, second) => comparePositions(first.position, second.position));
  const orderedRuntime = orderedBuildings.map((building) => {
    const runtime = draft.buildingRuntime.get(positionKey(building.position));
    if (!runtime) throw new Error(`Missing building runtime at ${positionKey(building.position)}`);
    return runtime;
  });
  const rateModifiers = input.technologyRateModifiers ?? {
    extractionSpeedMultiplierPermille:
      BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
    beltSpeedMultiplierPermille:
      BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
  };
  const extractionPlan = planExtractionStage(
    orderedBuildings,
    input.seed,
    input.content,
    input.compiledContent,
    draft.nextItemId,
    rateModifiers.extractionSpeedMultiplierPermille
  );
  if (draft.civilizationState) draft.civilizationState.tick = input.tick;
  const bridgeDraft = draft.civilizationState ? createCivilizationBridgeDraft(draft.civilizationState) : null;
  const civilizationDefinition = input.bridgeComposition?.definition ?? null;
  const receiverEndpoints = input.bridgeComposition
    ? expandAggregateHubPhysicalEndpoints(
        orderedBridgePhysicalEndpoints(input.bridgeComposition),
        input.compiledContent
      ).map((receiver) => ({
        position: { ...receiver.position },
        endpoint: { ...receiver.endpoint, anchor: { ...receiver.endpoint.anchor } }
      }))
    : [];
  const topology = createTransportTopology(
    orderedBuildings,
    (position) => physicalBuildingAt(orderedBuildings, position, input.compiledContent),
    input.compiledContent,
    receiverEndpoints
  );
  const result = runSimulationStep({
    seed: input.seed,
    tick: input.tick,
    orderedBuildings,
    buildingAt: (position) => physicalBuildingAt(orderedBuildings, position, input.compiledContent),
    runtimeByPosition: draft.buildingRuntime,
    orderedRuntime,
    buildingCounts: input.buildingCounts,
    transportTopology: topology,
    content: input.content,
    beltProgressPerTick: effectiveBeltProgressPerTick(
      input.content.beltProgressPerTick,
      rateModifiers.beltSpeedMultiplierPermille
    ),
    compiledContent: input.compiledContent,
    progression: draft.progression,
    nextItemId: draft.nextItemId,
    extractionPlan,
    deliveryRecords: draft.deliveryRecords,
    deliveredByItem: draft.deliveredByItem,
    emit: (event) => draft.domainEvents.push(event),
    onDelivery: (itemId: ItemId, candidate?: TransportDeliveryCandidate) => {
      let accountingPath: "legacy-hub" | "construction" | "sustained" | undefined;
      const bridgeDefinition = input.bridgeComposition?.definition ?? null;
      if (candidate && bridgeDraft && civilizationDefinition && bridgeDefinition) {
        const diagnostic = applyCandidateToDraft(
          bridgeDraft,
          civilizationDefinition,
          bridgeDefinition,
          candidate,
          true,
          input.tick,
          bridgeDraft.diagnostics.length,
          candidate.receiver.receiverDefinitionId === "building.hub"
        );
        if (!diagnostic.ok) return false;
        if (diagnostic.accountingPath === "research") {
          throw new Error("bridge classification cannot originate a research path");
        }
        accountingPath = diagnostic.accountingPath;
      }
      const headquartersInbound = candidate?.receiver.receiverDefinitionId === "building.hub";
      if (candidate && headquartersInbound) {
        input.receiveHeadquartersInbound?.({
          itemId,
          itemInstanceId: candidate.item.id
        });
      }
      if (candidate && accountingPath !== "legacy-hub" && !headquartersInbound) return true;
      const current = draft.deliveredByItem[itemId];
      if (current === undefined) throw new Error(`Cannot deliver unknown item ${itemId}`);
      draft.delivered += 1;
      draft.deliveredByItem[itemId] = current + 1;
      draft.deliveryRecords.push({ tick: input.tick, itemId });
      draft.domainEvents.push({ type: "item.delivered", itemId });
      return true;
    }
  });
  draft.nextItemId = result.nextItemId;
  draft.deliveryRecords = result.deliveryRecords;
  let civilizationState: MutableCivilizationState | null = null;
  let civilizationEvents: readonly CivilizationEventEnvelope[] = [];
  let diagnostics: readonly BridgeDeliveryDiagnostic[] = [];
  if (bridgeDraft && civilizationDefinition) {
    projectCompletedObjectivesToTechnology(
      draft.progression,
      bridgeDraft.state,
      input.objectiveTechnologyMapping,
      bridgeDraft.events
    );
    advanceConstruction(bridgeDraft.state, civilizationDefinition, bridgeDraft.events);
    advanceSupply(bridgeDraft.state, civilizationDefinition, bridgeDraft.events);
    refreshEraQualification(bridgeDraft.state, civilizationDefinition, bridgeDraft.events);
    civilizationEvents = commitCivilizationEvents(bridgeDraft.state, bridgeDraft.events);
    civilizationState = validateCivilizationBridgeDraft(bridgeDraft, civilizationDefinition) as MutableCivilizationState;
    draft.civilizationState = civilizationState;
    draft.civilizationEvents = [...civilizationEvents];
    diagnostics = bridgeDraft.diagnostics.map(cloneBridgeDeliveryDiagnostic);
    draft.diagnostics = [...diagnostics];
  }
  input.afterDraft?.(draft);
  validateSimulationTickDraft(draft, input);
  if (input.forceValidationFailure) {
    throw new Error("forced whole-tick invariant failure");
  }
  const commitPlan = createSimulationTickCommitPlan(draft, input);
  return {
    draft,
    commitPlan,
    civilizationState: draft.civilizationState,
    civilizationEvents: draft.civilizationEvents,
    diagnostics: draft.diagnostics
  };
}

function validateSimulationTickDraft(
  draft: SimulationTickDraft,
  input: SimulationTickTransactionInput
): void {
  if (!Number.isSafeInteger(draft.delivered) || draft.delivered < 0 ||
      !Number.isSafeInteger(draft.nextItemId) || draft.nextItemId <= 0) {
    throw new Error("simulation tick draft counters are invalid");
  }
  if (input.bridgeComposition) {
    if (!draft.civilizationState || draft.civilizationState.tick !== input.tick) {
      throw new Error("simulation tick draft civilization state is invalid");
    }
    validateCivilizationState(draft.civilizationState, input.bridgeComposition.definition);
  } else if (draft.civilizationState) {
    throw new Error("simulation tick draft has unexpected civilization state");
  }
  validateSave({
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    contentVersion: input.content.contentVersion,
    rulesetVersion: input.content.rulesetVersion,
    seed: input.seed,
    tick: input.tick,
    fractionalTicks: 0,
    delivered: draft.delivered,
    deliveredByItem: draft.deliveredByItem,
    nextItemId: draft.nextItemId,
    buildings: [...draft.buildings.values()],
    deliveryRecords: draft.deliveryRecords,
    buildingRuntime: [...draft.buildingRuntime.values()].map((runtime) => ({
      position: { ...runtime.position },
      blockedTicks: runtime.blockedTicks,
      operatingState: runtime.operatingState,
      stateSinceTick: runtime.stateSinceTick,
      lastRejection: runtime.lastRejection,
      outputTicks: [...runtime.outputTicks]
    })),
    progression: {
      currentObjectiveId: draft.progression.currentObjectiveId,
      completedObjectiveIds: [...draft.progression.completedObjectiveIds],
      unlockedContentIds: [...draft.progression.unlockedContentIds],
      tutorialStepId: draft.progression.tutorialStepId,
      tutorialFacts: draft.progression.tutorialFacts,
      sustainedObjectives: [...draft.progression.sustainedObjectives.values()]
    }
  }, input.content);
  if (!draft.domainEvents.every(isValidDomainEvent) ||
      !validateCivilizationEventEnvelopes(draft.civilizationEvents, input.tick) ||
      !draft.diagnostics.every((diagnostic, index) =>
        input.content.itemIds.includes(diagnostic.itemId as ItemId) &&
        isValidBridgeDeliveryDiagnostic(
          diagnostic,
          index,
          input.tick,
          input.bridgeComposition?.definition ?? null
        ))) {
    throw new Error("simulation tick draft publication is invalid");
  }
  if (draft.buildings.size !== draft.buildingRuntime.size) {
    throw new Error("simulation tick draft building/runtime keys differ");
  }
  if (draft.buildings.size !== input.buildings.size ||
      [...draft.buildings.keys()].some((key) => !input.buildings.has(key)) ||
      draft.buildingRuntime.size !== input.buildingRuntime.size ||
      [...draft.buildingRuntime.keys()].some((key) => !input.buildingRuntime.has(key))) {
    throw new Error("simulation tick draft structure changed");
  }
}

function createSimulationTickCommitPlan(
  draft: SimulationTickDraft,
  input: SimulationTickTransactionInput
): SimulationTickCommitPlan {
  return {
    buildings: [...draft.buildings].map(([key, next]) => ({
      target: input.buildings.get(key)!,
      next
    })),
    buildingRuntime: [...draft.buildingRuntime].map(([key, next]) => ({
      target: input.buildingRuntime.get(key)!,
      next
    }))
  };
}
