import {
  ITEM_PROGRESS_MAX,
  type BuildingState,
  type GridPosition,
  type ItemId,
  type ItemState,
  type SimulationContent,
  type SplitterInputPortId,
  type SplitterOutputPortId,
  type TransferRejectionReason
} from "../domain/simulation-model";
import {
  resolveBuildingPortSourceCell,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  peekBuildingOutput,
  removeBuildingOutput
} from "../domain/building-output";
import {
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { HUB_POSITION } from "../world/world-query";
import {
  isHubReceiverPositionForContent
} from "../domain/hub-spatial-authority";
import {
  createTransportReceiverIndex,
  transportDeliveryCandidate,
  transportOutputForSource,
  transportReceiverAt,
  type TransportPhysicalReceiver
} from "./bridge-physical-endpoints";
import type { TransportDeliveryCandidate } from "../domain/civilization-logistics-bridge-contract";
import {
  acceptTransportInput,
  isReceiverOpen,
  outputSourcePosition,
  transferRejectionReason
} from "./transport-transfer-rules";

export {
  inspectBuildingOutputEdge
} from "./output-edge-inspection";

const NO_TARGET = -1;
const HUB_TARGET = -2;
const NO_SPLITTER_RESULTS: readonly SplitterTransferStageResult[] =
  Object.freeze([]);

export interface TransportTopology {
  readonly targetIndexBySource: Int32Array;
  readonly splitterTargetsBySource: readonly (
    | SplitterTransportTargets
    | null
  )[];
  readonly receiverBySource: readonly (TransportPhysicalReceiver | null)[];
  readonly receiverOpen: Uint8Array;
}

export interface SplitterTransportTarget {
  readonly portId: SplitterOutputPortId;
  readonly position: GridPosition;
  readonly targetIndex: number;
  readonly receiver?: TransportPhysicalReceiver;
}

export interface SplitterTransportTargets {
  readonly left: SplitterTransportTarget;
  readonly right: SplitterTransportTarget;
}

export interface SplitterTransferAttemptResult {
  readonly inputPortId?: SplitterInputPortId;
  readonly portId: SplitterOutputPortId;
  readonly itemId?: ItemId;
  readonly sourcePosition?: GridPosition;
  readonly targetPosition: GridPosition;
  readonly targetIndex: number | null;
  readonly targetIsHub: boolean;
  readonly outcome: "transferred" | "delivered" | "rejected";
  readonly reason: TransferRejectionReason | null;
}

export interface SplitterTransferStageResult {
  readonly sourceIndex: number;
  readonly itemId: ItemId;
  readonly attempts: readonly SplitterTransferAttemptResult[];
}

export function createTransportTopology(
  orderedBuildings: readonly BuildingState[],
  buildingAt:
    | ReadonlyMap<string, BuildingState>
    | ((position: GridPosition) => BuildingState | null),
  compiledContent?: CompiledSimulationContent,
  receiverEndpoints: readonly TransportPhysicalReceiver[] = []
): TransportTopology {
  const indexByBuilding = new Map<BuildingState, number>();
  for (let index = 0; index < orderedBuildings.length; index += 1) {
    const building = orderedBuildings[index];
    if (building) indexByBuilding.set(building, index);
  }
  const targetIndexBySource = new Int32Array(
    orderedBuildings.length
  );
  targetIndexBySource.fill(NO_TARGET);
  const splitterTargetsBySource: (
    | SplitterTransportTargets
    | null
  )[] = Array.from(
    { length: orderedBuildings.length },
    () => null
  );
  const receiverByPosition = createTransportReceiverIndex(receiverEndpoints);
  const receiverBySource: (TransportPhysicalReceiver | null)[] = Array.from(
    { length: orderedBuildings.length },
    () => null
  );
  for (let index = 0; index < orderedBuildings.length; index += 1) {
    const source = orderedBuildings[index];
    if (!source) continue;
    if (source.kind === "splitter" ||
        source.kind === "splitter-four-phase") {
      if (!compiledContent) {
        throw new Error(
          "Splitter transport topology requires compiled content"
        );
      }
      const definition = requireSimBuildingDefinition(
        compiledContent,
        source.buildingId,
        "transport-topology.splitter"
      );
      const ports = resolveBuildingPortTargets(
        definition,
        source.position,
        source.direction
      );
      const left = requiredSplitterTarget(
        ports,
        "output.left",
        indexByBuilding,
        buildingAt,
        receiverByPosition,
        compiledContent
      );
      const right = requiredSplitterTarget(
        ports,
        "output.right",
        indexByBuilding,
        buildingAt,
        receiverByPosition,
        compiledContent
      );
      splitterTargetsBySource[index] = { left, right };
      continue;
    }
    const output = compiledContent ? transportOutputForSource(source, compiledContent) : null;
    const fallback = { x: source.position.x, y: source.position.y };
    const vector = source.direction === 0 ? { x: 0, y: -1 } : source.direction === 1 ? { x: 1, y: 0 } : source.direction === 2 ? { x: 0, y: 1 } : { x: -1, y: 0 };
    const targetPosition = output?.position ?? { x: fallback.x + vector.x, y: fallback.y + vector.y };
    const receiver = output ? transportReceiverAt(receiverByPosition, targetPosition, output.portId) : undefined;
    receiverBySource[index] = receiver ?? null;
    if (receiver) {
      targetIndexBySource[index] = HUB_TARGET;
      continue;
    }
    if (compiledContent
      ? isHubReceiverPositionForContent(targetPosition, compiledContent)
      : targetPosition.x === HUB_POSITION.x &&
        targetPosition.y === HUB_POSITION.y) {
      targetIndexBySource[index] = HUB_TARGET;
      continue;
    }
    const target =
      typeof buildingAt === "function"
        ? buildingAt(targetPosition) ?? undefined
        : buildingAt.get(`${targetPosition.x},${targetPosition.y}`);
    if (!target) continue;
    const targetIndex = indexByBuilding.get(target);
    if (targetIndex === undefined) {
      throw new Error(
        "Transport topology contains an unordered building"
      );
    }
    targetIndexBySource[index] = targetIndex;
  }
  return {
    targetIndexBySource,
    splitterTargetsBySource,
    receiverBySource,
    receiverOpen: new Uint8Array(orderedBuildings.length)
  };
}

function requiredSplitterTarget(
  ports: ReturnType<typeof resolveBuildingPortTargets>,
  portId: SplitterOutputPortId,
  indexByBuilding: ReadonlyMap<BuildingState, number>,
  buildingAt:
    | ReadonlyMap<string, BuildingState>
    | ((position: GridPosition) => BuildingState | null),
  receiverByPosition: ReadonlyMap<string, TransportPhysicalReceiver>,
  compiledContent: CompiledSimulationContent
): SplitterTransportTarget {
  const port = ports.find(
    (candidate) =>
      candidate.portId === portId &&
      candidate.kind === "output"
  );
  if (!port) {
    throw new Error(
      `Splitter transport topology is missing ${portId}`
    );
  }
  const position = { ...port.position };
  if (isHubReceiverPositionForContent(position, compiledContent)) {
    const receiver = transportReceiverAt(receiverByPosition, position, portId);
    return receiver
      ? { portId, position, targetIndex: HUB_TARGET, receiver }
      : { portId, position, targetIndex: HUB_TARGET };
  }
  const receiver = transportReceiverAt(receiverByPosition, position, portId);
  if (receiver) return { portId, position, targetIndex: HUB_TARGET, receiver };
  const target =
    typeof buildingAt === "function"
      ? buildingAt(position) ?? undefined
      : buildingAt.get(`${position.x},${position.y}`);
  if (!target) {
    return { portId, position, targetIndex: NO_TARGET };
  }
  const targetIndex = indexByBuilding.get(target);
  if (targetIndex === undefined) {
    throw new Error(
      "Transport topology contains an unordered building"
    );
  }
  return { portId, position, targetIndex };
}

export function advanceTransportProgress(
  building: Extract<
    BuildingState,
    { readonly kind: "belt" | "splitter" | "splitter-four-phase" }
  >,
  beltProgressPerTick: number
): void {
  if (!Number.isSafeInteger(beltProgressPerTick) || beltProgressPerTick < 1) {
    throw new Error("beltProgressPerTick must be a positive safe integer");
  }
  const items = building.kind === "splitter-four-phase"
    ? [building.inputLeftItem, building.inputRightItem]
    : [building.item];
  for (const item of items) {
    if (!item) continue;
    item.progress = Math.min(
      ITEM_PROGRESS_MAX,
      item.progress + beltProgressPerTick
    );
  }
}

export function runTransferStage(
  orderedBuildings: readonly BuildingState[],
  compiledContent: CompiledSimulationContent,
  onOutcome: (
    kind: "transferred" | "delivered" | "rejected",
    sourceIndex: number,
    targetIndex: number | null,
    itemId: ItemId,
    reason: TransferRejectionReason | null,
    candidate?: TransportDeliveryCandidate
  ) => boolean | void,
  topology: TransportTopology,
  sourceIndexes?: readonly number[]
): readonly SplitterTransferStageResult[] {
  if (
    topology.targetIndexBySource.length !==
      orderedBuildings.length ||
      topology.splitterTargetsBySource.length !==
      orderedBuildings.length ||
    topology.receiverBySource.length !== orderedBuildings.length ||
    topology.receiverOpen.length !== orderedBuildings.length
  ) {
    throw new Error("Transport topology size is stale");
  }
  const receiverOpen = topology.receiverOpen;
  const sources = sourceIndexes ?? orderedBuildings.keys();
  if (sourceIndexes) {
    initializeWriteSetReceivers(
      sourceIndexes,
      topology,
      orderedBuildings,
      receiverOpen
    );
  } else {
    for (const index of orderedBuildings.keys()) {
      const building = orderedBuildings[index];
      receiverOpen[index] = building && isReceiverOpen(building) ? 1 : 0;
    }
  }

  let splitterResults: SplitterTransferStageResult[] | null =
    null;
  for (const sourceIndex of sources) {
    const source = orderedBuildings[sourceIndex];
    if (!source) continue;
    if (source.kind === "splitter-four-phase") {
      const targets =
        topology.splitterTargetsBySource[sourceIndex];
      if (!targets) {
        throw new Error(
          "Splitter transport topology is missing output targets"
        );
      }
      const result = routeFourPhaseSplitter(
        source,
        sourceIndex,
        targets,
        orderedBuildings,
        receiverOpen,
        compiledContent,
        onOutcome,
        new Set(
          [source.inputLeftItem, source.inputRightItem]
            .filter((item): item is ItemState =>
              item !== null && item.progress >= ITEM_PROGRESS_MAX
            )
            .map((item) => item.id)
        )
      );
      if (result) (splitterResults ??= []).push(result);
      continue;
    }
    const item = peekBuildingOutput(source);
    if (!item || item.progress < ITEM_PROGRESS_MAX) continue;
    if (source.kind === "splitter") {
      const targets = topology.splitterTargetsBySource[sourceIndex];
      if (!targets) throw new Error("Splitter transport topology is missing output targets");
      (splitterResults ??= []).push(routeSplitterItem(
        source, sourceIndex, item.itemId, targets, orderedBuildings,
        receiverOpen, compiledContent, onOutcome
      ));
      continue;
    }
    const itemId = item.itemId;
    const targetIndex =
      topology.targetIndexBySource[sourceIndex] ?? NO_TARGET;
    const receiver = topology.receiverBySource[sourceIndex] ?? null;

    const target =
      targetIndex >= 0
        ? orderedBuildings[targetIndex]
        : undefined;
    const targetIsHub = targetIndex === HUB_TARGET && !receiver;
    const physicalSourcePosition = outputSourcePosition(
      source,
      compiledContent
    );
    const rejection = receiver
      ? null
      : transferRejectionReason(
          physicalSourcePosition,
          itemId,
          target,
          targetIsHub,
          targetIndex >= 0
            ? receiverOpen[targetIndex] === 1
            : false,
          compiledContent
        );

    if (!rejection && (targetIsHub || receiver)) {
      const accepted = onOutcome(
        "delivered",
        sourceIndex,
        null,
        itemId,
        null,
        receiver ? transportDeliveryCandidate(source, item, receiver) : undefined
      );
      if (accepted === false) continue;
      const deliveredItem = removeBuildingOutput(source);
      if (!deliveredItem) throw new Error("Transport source output disappeared");
      if (source.kind === "tuner") source.processingTicks = 0;
      continue;
    }

    if (rejection) {
      onOutcome(
        "rejected",
        sourceIndex,
        targetIndex >= 0 ? targetIndex : null,
        itemId,
        rejection
      );
      continue;
    }
    if (!target) continue;
    if (target.kind === "extractor" || target.kind === "passive") {
      throw new Error("An extractor cannot receive transport items");
    }

    acceptTransportInput(
      physicalSourcePosition,
      target,
      item,
      compiledContent
    );
    const removed = removeBuildingOutput(source);
    if (removed !== item) {
      throw new Error("Transport source FIFO changed during transfer");
    }
    if (source.kind === "tuner") source.processingTicks = 0;
    receiverOpen[targetIndex] = 0;
    onOutcome(
      "transferred",
      sourceIndex,
      targetIndex,
      itemId,
      null
    );
  }
  return splitterResults ?? NO_SPLITTER_RESULTS;
}

function initializeWriteSetReceivers(
  sourceIndexes: readonly number[],
  topology: TransportTopology,
  orderedBuildings: readonly BuildingState[],
  receiverOpen: Uint8Array
): void {
  const initialize = (index: number): void => {
    if (index < 0) return;
    const building = orderedBuildings[index];
    receiverOpen[index] = building && isReceiverOpen(building) ? 1 : 0;
  };
  for (const sourceIndex of sourceIndexes) {
    const targetIndex = topology.targetIndexBySource[sourceIndex] ?? NO_TARGET;
    initialize(targetIndex);
    const splitterTargets = topology.splitterTargetsBySource[sourceIndex];
    if (!splitterTargets) continue;
    initialize(splitterTargets.left.targetIndex);
    initialize(splitterTargets.right.targetIndex);
  }
}

function routeSplitterItem(
  source: Extract<
    BuildingState,
    { readonly kind: "splitter" }
  >,
  sourceIndex: number,
  itemId: ItemId,
  targets: SplitterTransportTargets,
  orderedBuildings: readonly BuildingState[],
  receiverOpen: Uint8Array,
  compiledContent: CompiledSimulationContent,
  onOutcome: (
    kind: "transferred" | "delivered" | "rejected",
    sourceIndex: number,
    targetIndex: number | null,
    itemId: ItemId,
    reason: TransferRejectionReason | null,
    candidate?: TransportDeliveryCandidate
  ) => boolean | void
): SplitterTransferStageResult {
  const preferred = source.nextOutputPortId;
  const fallback = otherSplitterPort(preferred);
  const orderedTargets = [
    targetForPort(targets, preferred),
    targetForPort(targets, fallback)
  ] as const;
  const attempts: SplitterTransferAttemptResult[] = [];

  for (const output of orderedTargets) {
    const targetIndex = output.targetIndex;
    const receiver = output.receiver;
    const target =
      targetIndex >= 0
        ? orderedBuildings[targetIndex]
        : undefined;
    const targetIsHub = targetIndex === HUB_TARGET && !receiver;
    const rejection = receiver
      ? null
      : transferRejectionReason(
          source.position,
          itemId,
          target,
          targetIsHub,
          targetIndex >= 0
            ? receiverOpen[targetIndex] === 1
            : false,
          compiledContent
        );
    if (rejection) {
      attempts.push({
        portId: output.portId,
        targetPosition: { ...output.position },
        targetIndex: targetIndex >= 0 ? targetIndex : null,
        targetIsHub,
        outcome: "rejected",
        reason: rejection
      });
      continue;
    }

    if (targetIsHub || receiver) {
      const accepted = onOutcome(
        "delivered",
        sourceIndex,
        null,
        itemId,
        null,
        receiver ? transportDeliveryCandidate(source, source.item!, receiver) : undefined
      );
      if (accepted === false) {
        attempts.push({
          portId: output.portId,
          targetPosition: { ...output.position },
          targetIndex: null,
          targetIsHub,
          outcome: "rejected",
          reason: null
        });
        continue;
      }
      const deliveredItem = removeBuildingOutput(source);
      if (!deliveredItem) {
        throw new Error("Splitter output disappeared");
      }
      source.nextOutputPortId = otherSplitterPort(output.portId);
      attempts.push({
        portId: output.portId,
        targetPosition: { ...output.position },
        targetIndex: null,
        targetIsHub,
        outcome: "delivered",
        reason: null
      });
      return { sourceIndex, itemId, attempts };
    }
    if (!target || target.kind === "extractor" || target.kind === "passive") {
      throw new Error(
        "A successful splitter target must be a receiver"
      );
    }

    const item = source.item;
    if (!item) {
      throw new Error("Splitter output disappeared");
    }
    acceptTransportInput(
      source.position,
      target,
      item,
      compiledContent
    );
    const removed = removeBuildingOutput(source);
    if (removed !== item) {
      throw new Error(
        "Splitter source changed during transfer"
      );
    }
    receiverOpen[targetIndex] = 0;
    source.nextOutputPortId = otherSplitterPort(output.portId);
    attempts.push({
      portId: output.portId,
      targetPosition: { ...output.position },
      targetIndex,
      targetIsHub: false,
      outcome: "transferred",
      reason: null
    });
    return { sourceIndex, itemId, attempts };
  }

  return { sourceIndex, itemId, attempts };
}

function routeFourPhaseSplitter(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  sourceIndex: number,
  targets: SplitterTransportTargets,
  orderedBuildings: readonly BuildingState[],
  receiverOpen: Uint8Array,
  compiledContent: CompiledSimulationContent,
  onOutcome: (
    kind: "transferred" | "delivered" | "rejected",
    sourceIndex: number,
    targetIndex: number | null,
    itemId: ItemId,
    reason: TransferRejectionReason | null,
    candidate?: TransportDeliveryCandidate
  ) => boolean | void,
  eligibleItemIds: ReadonlySet<number>
): SplitterTransferStageResult | null {
  const preferredInput = source.nextPreferredInputPortId;
  const inputOrder = [preferredInput, otherInputPort(preferredInput)] as const;
  const preferredOutput = phaseOutput(source.distributionPhaseIndex);
  const outputOrder = [preferredOutput, otherSplitterPort(preferredOutput)] as const;
  const attempts: SplitterTransferAttemptResult[] = [];

  for (const inputPortId of inputOrder) {
    const item = inputItem(source, inputPortId);
    if (
      !item ||
      item.progress < ITEM_PROGRESS_MAX ||
      !eligibleItemIds.has(item.id)
    ) continue;
    for (const outputPortId of outputOrder) {
      const output = targetForPort(targets, outputPortId);
      const attempt = attemptSplitterTransfer(
        source,
        sourceIndex,
        inputPortId,
        item,
        output,
        orderedBuildings,
        receiverOpen,
        compiledContent,
        onOutcome
      );
      attempts.push(attempt);
      if (attempt.outcome === "rejected") continue;
      setInputItem(source, inputPortId, null);
      source.nextPreferredInputPortId = otherInputPort(inputPortId);
      if (outputPortId === preferredOutput) {
        source.distributionPhaseIndex =
          ((source.distributionPhaseIndex + 1) % 4) as 0 | 1 | 2 | 3;
      }
      return { sourceIndex, itemId: item.itemId, attempts };
    }
  }
  const attemptedItemId = attempts.find((attempt) => attempt.itemId)?.itemId;
  return attemptedItemId
    ? { sourceIndex, itemId: attemptedItemId, attempts }
    : null;
}

function attemptSplitterTransfer(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  sourceIndex: number,
  inputPortId: SplitterInputPortId,
  item: ItemState,
  output: SplitterTransportTarget,
  orderedBuildings: readonly BuildingState[],
  receiverOpen: Uint8Array,
  compiledContent: CompiledSimulationContent,
  onOutcome: (
    kind: "transferred" | "delivered" | "rejected",
    sourceIndex: number,
    targetIndex: number | null,
    itemId: ItemId,
    reason: TransferRejectionReason | null,
    candidate?: TransportDeliveryCandidate
  ) => boolean | void
): SplitterTransferAttemptResult {
  const physicalSourcePosition = splitterOutputSourcePosition(
    source,
    output.portId,
    compiledContent
  );
  const targetIndex = output.targetIndex;
  const receiver = output.receiver;
  const target = targetIndex >= 0 ? orderedBuildings[targetIndex] : undefined;
  const targetIsHub = targetIndex === HUB_TARGET && !receiver;
  const rejection = receiver ? null : transferRejectionReason(
    physicalSourcePosition,
    item.itemId,
    target,
    targetIsHub,
    targetIndex >= 0 ? receiverOpen[targetIndex] === 1 : false,
    compiledContent
  );
  const base = {
    inputPortId,
    portId: output.portId,
    itemId: item.itemId,
    sourcePosition: { ...physicalSourcePosition },
    targetPosition: { ...output.position },
    targetIndex: targetIndex >= 0 ? targetIndex : null,
    targetIsHub
  } as const;
  if (rejection) return { ...base, outcome: "rejected", reason: rejection };

  if (targetIsHub || receiver) {
    const accepted = onOutcome(
      "delivered", sourceIndex, null, item.itemId, null,
      receiver ? transportDeliveryCandidate(source, item, receiver) : undefined
    );
    return accepted === false
      ? { ...base, targetIndex: null, outcome: "rejected", reason: "target-full" }
      : { ...base, targetIndex: null, outcome: "delivered", reason: null };
  }
  if (!target || target.kind === "extractor" || target.kind === "passive") {
    throw new Error("A successful splitter target must be a receiver");
  }
  acceptTransportInput(
    physicalSourcePosition,
    target,
    item,
    compiledContent
  );
  receiverOpen[targetIndex] = 0;
  onOutcome("transferred", sourceIndex, targetIndex, item.itemId, null);
  return { ...base, targetIndex, outcome: "transferred", reason: null };
}

function splitterOutputSourcePosition(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  outputPortId: SplitterOutputPortId,
  compiledContent: CompiledSimulationContent
): GridPosition {
  const definition = requireSimBuildingDefinition(
    compiledContent,
    source.buildingId,
    "transport-transfer.four-phase-output"
  );
  const sourceCell = resolveBuildingPortSourceCell(
    definition,
    source.position,
    source.direction,
    outputPortId
  );
  if (!sourceCell) {
    throw new Error(`Four-phase splitter lacks source cell for ${outputPortId}`);
  }
  return sourceCell;
}

function inputItem(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  portId: SplitterInputPortId
): ItemState | null {
  return portId === "input.left" ? source.inputLeftItem : source.inputRightItem;
}

function setInputItem(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  portId: SplitterInputPortId,
  item: ItemState | null
): void {
  if (portId === "input.left") source.inputLeftItem = item;
  else source.inputRightItem = item;
}

function otherInputPort(portId: SplitterInputPortId): SplitterInputPortId {
  return portId === "input.left" ? "input.right" : "input.left";
}

export function phaseOutput(
  phase: 0 | 1 | 2 | 3
): SplitterOutputPortId {
  return phase === 0 || phase === 3 ? "output.left" : "output.right";
}

function targetForPort(
  targets: SplitterTransportTargets,
  portId: SplitterOutputPortId
): SplitterTransportTarget {
  return portId === "output.left"
    ? targets.left
    : targets.right;
}

export function otherSplitterPort(
  portId: SplitterOutputPortId
): SplitterOutputPortId {
  return portId === "output.left"
    ? "output.right"
    : "output.left";
}
