import { ITEM_PROGRESS_MAX, isValidDomainEvent, type BuildingCounts, type BuildingState, type DeliveredByItem, type DeliveryRecord, type DomainEvent, type GridPosition, type ItemId, type ItemState, type SimulationContent } from "../domain/simulation-model";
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
import { createTransportTopology, type TransportTopology } from "./transport-system";
import type { TechnologyRateModifiers } from "../domain/technology-model";
import {
  BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
  effectiveBeltProgressPerTick
} from "../domain/technology-rate-effects";
import {
  createPhysicalBuildingIndex,
  expandAggregateHubPhysicalEndpoints,
  orderedBridgePhysicalEndpoints,
} from "./bridge-physical-endpoints";
import { createCivilizationBridgeDraft, applyCandidateToDraft, isValidBridgeDeliveryDiagnostic, validateCivilizationBridgeDraft } from "./civilization-bridge-draft";
import { commitCivilizationEvents } from "./civilization-bridge-transaction";
import { advanceConstruction } from "./civilization-construction";
import { advanceSupply } from "./civilization-supply";
import { refreshEraQualification } from "./civilization-era";
import {
  projectCompletedObjectivesToTechnology,
  projectCompletedResearchToCivilization
} from "../domain/civilization-research-projection";
import { validateSave } from "../persistence/save-validation";
import { CURRENT_SAVE_SCHEMA_VERSION } from "../persistence/save-schema";
import { validateCivilizationEventEnvelopes } from "./civilization-bridge-transaction";
import { DeliveryStatisticsRing } from "./delivery-statistics";

const TICK_BUILDING_SCRATCH: unique symbol = Symbol("tickBuildingScratch");
const TICK_RUNTIME_SCRATCH: unique symbol = Symbol("tickRuntimeScratch");
const TICK_RUNTIME_OUTPUT_SCRATCH: unique symbol = Symbol("tickRuntimeOutputScratch");
const TICK_ITEM_SCRATCH: unique symbol = Symbol("tickItemScratch");

/**
 * A tick-local map view which owns only objects in the physical write-set.
 *
 * World structure cannot change while a simulation tick is being evaluated,
 * so keys are delegated to the committed map while mutable values live in the
 * Map overlay. Extending Map keeps the existing internal APIs intact without
 * allocating and populating another world-sized hash table every tick.
 */
class TickWriteSetMap<Value> extends Map<string, Value> {
  constructor(
    private readonly base: ReadonlyMap<string, Value>,
    mutableKeys: Iterable<string>,
    clone: (value: Value) => Value
  ) {
    super();
    for (const key of mutableKeys) {
      const value = base.get(key);
      if (value === undefined) {
        throw new Error(`Tick write-set references missing key ${key}`);
      }
      super.set(key, clone(value));
    }
  }

  override get size(): number {
    return this.base.size;
  }

  override get(key: string): Value | undefined {
    return super.has(key) ? super.get(key) : this.base.get(key);
  }

  override has(key: string): boolean {
    return this.base.has(key);
  }

  override set(key: string, value: Value): this {
    if (!this.base.has(key)) {
      throw new Error("Simulation tick cannot change world structure");
    }
    return super.set(key, value);
  }

  override delete(_key: string): boolean {
    throw new Error("Simulation tick cannot change world structure");
  }

  override clear(): void {
    throw new Error("Simulation tick cannot change world structure");
  }

  override keys(): MapIterator<string> {
    return this.base.keys() as MapIterator<string>;
  }

  override *values(): MapIterator<Value> {
    for (const key of this.base.keys()) {
      yield this.get(key)!;
    }
  }

  override *entries(): MapIterator<[string, Value]> {
    for (const key of this.base.keys()) {
      yield [key, this.get(key)!];
    }
  }

  override [Symbol.iterator](): MapIterator<[string, Value]> {
    return this.entries();
  }

  override forEach(
    callbackfn: (value: Value, key: string, map: Map<string, Value>) => void,
    thisArg?: unknown
  ): void {
    for (const [key, value] of this.entries()) {
      callbackfn.call(thisArg, value, key, this);
    }
  }
}
export interface SimulationTickDraft {
  readonly buildings: Map<string, BuildingState>;
  readonly buildingRuntime: Map<string, BuildingRuntimeState>;
  readonly progression: ProgressionRuntimeState;
  delivered: number;
  deliveredByItem: Record<string, number>;
  nextItemId: number;
  readonly deliveryStatistics: DeliveryStatisticsRing;
  readonly deliveryRecords: DeliveryRecord[];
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
  civilizationState: CivilizationState | null,
  mutableBuildingKeys?: ReadonlySet<string>,
  mutableRuntimeKeys?: ReadonlySet<string>,
  deliveryStatistics?: DeliveryStatisticsRing,
  tick = 0
): SimulationTickDraft {
  const statistics = deliveryStatistics?.clone() ??
    DeliveryStatisticsRing.fromRecords(deliveryRecords, tick);
  statistics.advanceTo(tick);
  const draftBuildings = mutableBuildingKeys
    ? new TickWriteSetMap(
        buildings,
        mutableBuildingKeys,
        cloneBuildingForTick
      )
    : new Map([...buildings.entries()].map(([key, building]) => [
        key,
        cloneBuilding(building)
      ]));
  const draftRuntime = mutableRuntimeKeys
    ? new TickWriteSetMap(
        buildingRuntime,
        mutableRuntimeKeys,
        cloneRuntimeForTick
      )
    : new Map([...buildingRuntime.entries()].map(([key, runtime]) => [
        key,
        cloneSimulationRuntime(runtime)
      ]));
  return {
    buildings: draftBuildings,
    buildingRuntime: draftRuntime,
    progression: cloneSimulationProgression(progression),
    delivered,
    deliveredByItem: { ...deliveredByItem },
    nextItemId,
    deliveryStatistics: statistics,
    get deliveryRecords() {
      return statistics.records();
    },
    domainEvents: [],
    civilizationState: civilizationState ? cloneCivilizationState(civilizationState) as MutableCivilizationState : null,
    civilizationEvents: [],
    diagnostics: []
  };
}

function cloneBuildingForTick(building: BuildingState): BuildingState {
  // The hot path consists mostly of belts. Positions are immutable during a
  // tick, and a completed transport item is only read until transfer input
  // creates its reset-progress copy. Sharing those values avoids two nested
  // allocations per moving belt while preserving rollback isolation.
  if (building.kind === "belt") {
    const copy = tickBuildingScratch(building, () => ({
      buildingId: building.buildingId,
      kind: "belt",
      position: building.position,
      direction: building.direction,
      item: null
    })) as Extract<BuildingState, { readonly kind: "belt" }>;
    copy.direction = building.direction;
    copy.item = building.item ? cloneItemForTick(building.item) : null;
    return copy;
  }
  if (building.kind === "splitter") {
    const copy = tickBuildingScratch(building, () => ({
      buildingId: building.buildingId,
      kind: "splitter",
      position: building.position,
      direction: building.direction,
      item: null,
      nextOutputPortId: building.nextOutputPortId
    })) as Extract<BuildingState, { readonly kind: "splitter" }>;
    copy.direction = building.direction;
    copy.item = building.item ? cloneItemForTick(building.item) : null;
    copy.nextOutputPortId = building.nextOutputPortId;
    return copy;
  }
  return cloneBuilding(building);
}

type TickTransportBuilding = Extract<
  BuildingState,
  { readonly kind: "belt" | "splitter" }
>;

function tickBuildingScratch(
  building: TickTransportBuilding,
  create: () => TickTransportBuilding
): TickTransportBuilding {
  const owner = building as typeof building & {
    [TICK_BUILDING_SCRATCH]?: TickTransportBuilding;
  };
  if (!owner[TICK_BUILDING_SCRATCH]) {
    Object.defineProperty(owner, TICK_BUILDING_SCRATCH, {
      value: create(),
      enumerable: false
    });
  }
  return owner[TICK_BUILDING_SCRATCH]!;
}

function cloneItemForTick(item: ItemState): ItemState {
  const owner = item as ItemState & {
    [TICK_ITEM_SCRATCH]?: ItemState;
  };
  if (!owner[TICK_ITEM_SCRATCH]) {
    const copy: ItemState = { ...item };
    Object.defineProperty(owner, TICK_ITEM_SCRATCH, {
      value: copy,
      enumerable: false
    });
    Object.defineProperty(copy, TICK_ITEM_SCRATCH, {
      value: item,
      enumerable: false
    });
  }
  const copy = owner[TICK_ITEM_SCRATCH]!;
  copy.progress = item.progress;
  return copy;
}

function cloneRuntimeForTick(
  runtime: BuildingRuntimeState
): BuildingRuntimeState {
  const owner = runtime as BuildingRuntimeState & {
    [TICK_RUNTIME_SCRATCH]?: BuildingRuntimeState;
    [TICK_RUNTIME_OUTPUT_SCRATCH]?: number[];
  };
  let initialized = false;
  if (!owner[TICK_RUNTIME_SCRATCH]) {
    initialized = true;
    const outputTicks = [...runtime.outputTicks];
    Object.defineProperty(owner, TICK_RUNTIME_SCRATCH, {
      value: {
        ...runtime,
        position: runtime.position,
        outputTicks
      },
      enumerable: false
    });
    Object.defineProperty(owner, TICK_RUNTIME_OUTPUT_SCRATCH, {
      value: runtime.outputTicks,
      writable: true,
      enumerable: false
    });
  }
  const copy = owner[TICK_RUNTIME_SCRATCH]!;
  copy.blockedTicks = runtime.blockedTicks;
  copy.operatingState = runtime.operatingState;
  copy.stateSinceTick = runtime.stateSinceTick;
  copy.lastRejection = runtime.lastRejection;
  if (!initialized) {
    const outputTicks = owner[TICK_RUNTIME_OUTPUT_SCRATCH]!;
    outputTicks.length = 0;
    outputTicks.push(...runtime.outputTicks);
    owner[TICK_RUNTIME_OUTPUT_SCRATCH] = copy.outputTicks;
    copy.outputTicks = outputTicks;
  }
  if (runtime.recentSplitterBranchAttempts) {
    copy.recentSplitterBranchAttempts = Object.fromEntries(
      Object.entries(runtime.recentSplitterBranchAttempts).map(
        ([key, value]) => [key, value ? { ...value } : value]
      )
    );
  }
  return copy;
}
export interface SimulationTickTransactionInput {
  readonly seed: number;
  readonly tick: number;
  readonly content: SimulationContent;
  readonly compiledContent: CompiledSimulationContent;
  readonly buildings: ReadonlyMap<string, BuildingState>;
  /** Stable spatial order owned by SimulationWorldIndex. */
  readonly orderedBuildings?: readonly BuildingState[];
  /** Stable spatial order owned by SimulationWorldIndex. */
  readonly orderedBuildingKeys?: readonly string[];
  readonly buildingRuntime: ReadonlyMap<string, BuildingRuntimeState>;
  /** Runtime aligned with orderedBuildings and owned by SimulationWorldIndex. */
  readonly orderedRuntime?: readonly BuildingRuntimeState[];
  readonly progression: ProgressionRuntimeState;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly deliveryRecords: readonly DeliveryRecord[];
  readonly deliveryStatistics?: DeliveryStatisticsRing;
  readonly buildingCounts: BuildingCounts;
  /** Topology-version keyed derived graph owned by SimulationWorldIndex. */
  readonly transportTopology?: TransportTopology;
  /** Footprint-aware O(1) anchor lookup paired with the cached topology. */
  readonly buildingAnchorKeyAt?: (position: GridPosition) => string | null;
  readonly bridgeComposition: CivilizationLogisticsBridgeComposition | null;
  readonly objectiveTechnologyMapping: ObjectiveTechnologyMappingPort;
  readonly completedTechnologyIds?: readonly `technology.${string}`[];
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
  const rateModifiers = input.technologyRateModifiers ?? {
    extractionSpeedMultiplierPermille:
      BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
    beltSpeedMultiplierPermille:
      BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
  };
  const beltProgressPerTick = effectiveBeltProgressPerTick(
    input.content.beltProgressPerTick,
    rateModifiers.beltSpeedMultiplierPermille
  );
  const orderedSourceBuildings = input.orderedBuildings ?? (input.orderedBuildingKeys
    ? input.orderedBuildingKeys.map((key) => {
        const building = input.buildings.get(key);
        if (!building) throw new Error(`Missing ordered building at ${key}`);
        return building;
      })
    : [...input.buildings.values()].sort((first, second) =>
        comparePositions(first.position, second.position)
      ));
  const orderedSourceRuntime = input.orderedRuntime ?? orderedSourceBuildings.map(
    (building) => {
      const key = positionKey(building.position);
      const runtime = input.buildingRuntime.get(key);
      if (!runtime) throw new Error(`Missing ordered runtime at ${key}`);
      return runtime;
    }
  );
  const writeSet = input.afterDraft || !input.transportTopology
    ? null
    : tickWriteSet(
        orderedSourceBuildings,
        input.transportTopology,
        input.buildingRuntime,
        beltProgressPerTick
      );
  const draft = createSimulationTickDraft(
    input.buildings,
    input.buildingRuntime,
    input.progression,
    input.delivered,
    input.deliveredByItem,
    input.nextItemId,
    input.deliveryRecords,
    input.civilizationState,
    writeSet?.buildingKeys,
    writeSet?.runtimeKeys,
    input.deliveryStatistics,
    input.tick
  );
  const orderedBuildings = [...orderedSourceBuildings];
  const orderedRuntime = [...orderedSourceRuntime];
  if (writeSet) {
    for (const index of writeSet.buildingIndexes) {
      const key = positionKey(orderedSourceBuildings[index]!.position);
      orderedBuildings[index] = draft.buildings.get(key)!;
    }
    for (const index of writeSet.runtimeIndexes) {
      const key = positionKey(orderedSourceBuildings[index]!.position);
      orderedRuntime[index] = draft.buildingRuntime.get(key)!;
    }
  } else {
    for (let index = 0; index < orderedBuildings.length; index += 1) {
      const key = positionKey(orderedSourceBuildings[index]!.position);
      orderedBuildings[index] = draft.buildings.get(key)!;
      orderedRuntime[index] = draft.buildingRuntime.get(key)!;
    }
  }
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
  const physicalBuildingByCell = input.transportTopology
    ? null
    : createPhysicalBuildingIndex(orderedBuildings, input.compiledContent);
  const buildingAt = (position: GridPosition) => {
    const anchorKey = input.buildingAnchorKeyAt?.(position);
    if (anchorKey) return draft.buildings.get(anchorKey) ?? null;
    return physicalBuildingByCell?.get(positionKey(position)) ?? null;
  };
  const topology = input.transportTopology ?? createTransportTopology(
    orderedBuildings,
    buildingAt,
    input.compiledContent,
    input.bridgeComposition
      ? expandAggregateHubPhysicalEndpoints(
          orderedBridgePhysicalEndpoints(input.bridgeComposition),
          input.compiledContent
        ).map((receiver) => ({
          position: { ...receiver.position },
          endpoint: {
            ...receiver.endpoint,
            anchor: { ...receiver.endpoint.anchor }
          }
        }))
      : []
  );
  const result = runSimulationStep({
    seed: input.seed,
    tick: input.tick,
    orderedBuildings,
    buildingAt,
    runtimeByPosition: draft.buildingRuntime,
    orderedRuntime,
    buildingCounts: input.buildingCounts,
    transportTopology: topology,
    ...(writeSet
      ? { transportSourceIndexes: writeSet.transportSourceIndexes }
      : {}),
    content: input.content,
    beltProgressPerTick,
    compiledContent: input.compiledContent,
    progression: draft.progression,
    nextItemId: draft.nextItemId,
    extractionPlan,
    deliveryStatistics: draft.deliveryStatistics,
    deliveredByItem: draft.deliveredByItem,
    completedTechnologyIds: input.completedTechnologyIds ?? [],
    ...(writeSet
      ? { diagnosticBuildingIndexes: writeSet.runtimeIndexes }
      : {}),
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
      draft.deliveryStatistics.record(input.tick, itemId);
      draft.domainEvents.push({ type: "item.delivered", itemId });
      return true;
    }
  });
  draft.nextItemId = result.nextItemId;
  let civilizationState: MutableCivilizationState | null = null;
  let civilizationEvents: readonly CivilizationEventEnvelope[] = [];
  let diagnostics: readonly BridgeDeliveryDiagnostic[] = [];
  if (bridgeDraft && civilizationDefinition) {
    if (input.completedTechnologyIds) {
      projectCompletedResearchToCivilization(
        input.completedTechnologyIds,
        bridgeDraft.state,
        civilizationDefinition,
        bridgeDraft.events
      );
    } else {
      projectCompletedObjectivesToTechnology(
        draft.progression,
        bridgeDraft.state,
        input.objectiveTechnologyMapping,
        bridgeDraft.events
      );
    }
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
  const commitPlan = createSimulationTickCommitPlan(draft, input, writeSet);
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
  // Save validation is intentionally not part of the production tick hot
  // path. Save/load APIs validate the complete persisted projection at their
  // authority boundary. The test-only corruption seam still performs the
  // whole-world validation so atomicity fixtures can prove fail-closed
  // behavior without imposing an O(world) save projection every tick.
  if (input.afterDraft) {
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
  }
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
      draft.buildingRuntime.size !== input.buildingRuntime.size ||
      (input.afterDraft && (
        [...draft.buildings.keys()].some((key) => !input.buildings.has(key)) ||
        [...draft.buildingRuntime.keys()].some((key) => !input.buildingRuntime.has(key))
      ))) {
    throw new Error("simulation tick draft structure changed");
  }
}

function createSimulationTickCommitPlan(
  draft: SimulationTickDraft,
  input: SimulationTickTransactionInput,
  writeSet: TickWriteSet | null
): SimulationTickCommitPlan {
  const buildingKeys = writeSet?.buildingKeys ?? draft.buildings.keys();
  const runtimeKeys = writeSet?.runtimeKeys ?? draft.buildingRuntime.keys();
  return {
    buildings: [...buildingKeys].flatMap((key) => {
      const next = draft.buildings.get(key)!;
      const target = input.buildings.get(key)!;
      return next === target ? [] : [{ target, next }];
    }),
    buildingRuntime: [...runtimeKeys].flatMap((key) => {
      const next = draft.buildingRuntime.get(key)!;
      const target = input.buildingRuntime.get(key)!;
      return next === target ? [] : [{ target, next }];
    })
  };
}

/**
 * Computes the physical write-set before cloning the tick draft. Empty belts
 * and other inert structures stay shared with the committed world; every
 * potential producer, moving source, and receiver is cloned before mutation.
 * The transport graph is topology-version keyed, so this scan is linear and
 * does not rebuild spatial connectivity.
 */
interface TickWriteSet {
  readonly buildingIndexes: readonly number[];
  readonly runtimeIndexes: readonly number[];
  readonly transportSourceIndexes: readonly number[];
  readonly buildingKeys: ReadonlySet<string>;
  readonly runtimeKeys: ReadonlySet<string>;
}

function tickWriteSet(
  orderedBuildings: readonly BuildingState[],
  topology: TransportTopology,
  runtimeByPosition: ReadonlyMap<string, BuildingRuntimeState>,
  beltProgressPerTick: number
): TickWriteSet {
  const mutableBuildingIndexes = new Set<number>();
  const mutableRuntimeIndexes = new Set<number>();
  const transportSourceIndexes: number[] = [];
  const includeTarget = (targetIndex: number, runtime: boolean): void => {
    if (targetIndex < 0) return;
    mutableBuildingIndexes.add(targetIndex);
    if (runtime) mutableRuntimeIndexes.add(targetIndex);
  };

  for (let index = 0; index < orderedBuildings.length; index += 1) {
    const building = orderedBuildings[index];
    if (!building) continue;
    const runtime = runtimeByPosition.get(positionKey(building.position));
    if (!runtime) {
      throw new Error(`Missing building runtime at ${positionKey(building.position)}`);
    }
    const canProduceThisTick =
      building.kind === "extractor" || building.kind === "tuner";
    const transportItems = building.kind === "splitter-four-phase"
      ? [building.inputLeftItem, building.inputRightItem]
      : building.kind === "belt" || building.kind === "splitter"
        ? [building.item]
        : [];
    const hasTransportItem = transportItems.some(Boolean);
    if (!canProduceThisTick && !hasTransportItem) continue;

    mutableBuildingIndexes.add(index);
    const mayTransferThisTick = canProduceThisTick || transportItems.some(
      (item) => item !== null &&
        item.progress + beltProgressPerTick >= ITEM_PROGRESS_MAX
    );
    if (mayTransferThisTick) transportSourceIndexes.push(index);
    if (canProduceThisTick || mayTransferThisTick) {
      mutableRuntimeIndexes.add(index);
    }
    if (mayTransferThisTick) {
      includeTarget(
        topology.targetIndexBySource[index] ?? -1,
        true
      );
      const splitterTargets = topology.splitterTargetsBySource[index];
      if (splitterTargets) {
        includeTarget(splitterTargets.left.targetIndex, true);
        includeTarget(splitterTargets.right.targetIndex, true);
      }
    }
    if (runtime.blockedTicks !== 0 ||
        runtime.operatingState !== "ready" ||
        runtime.lastRejection !== null ||
        runtime.outputTicks.length > 0 ||
        runtime.recentSplitterBranchAttempts !== undefined) {
      mutableRuntimeIndexes.add(index);
    }
  }

  const keysForIndexes = (indexes: ReadonlySet<number>): ReadonlySet<string> => new Set(
    [...indexes].map((index) => {
      const building = orderedBuildings[index]!;
      return positionKey(building.position);
    })
  );
  const buildingIndexes = [...mutableBuildingIndexes].sort((a, b) => a - b);
  const runtimeIndexes = [...mutableRuntimeIndexes].sort((a, b) => a - b);
  return {
    buildingIndexes,
    runtimeIndexes,
    transportSourceIndexes,
    buildingKeys: keysForIndexes(mutableBuildingIndexes),
    runtimeKeys: keysForIndexes(mutableRuntimeIndexes)
  };
}
