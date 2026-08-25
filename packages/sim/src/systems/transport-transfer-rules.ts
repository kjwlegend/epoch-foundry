import {
  type BuildingState,
  type GridPosition,
  type ItemId,
  type OutputEdgeTarget,
  type PlacementPortConnectionStatus,
  type TransferRejectionReason
} from "../domain/simulation-model";
import {
  resolveBuildingPortSourceCell,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  findProcessorRecipe,
  findProcessorRecipeById,
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  bufferedTunerAccepts,
  isBufferedTuner
} from "../domain/buffered-processor-state";

export function transferRejectionReason(
  sourcePosition: GridPosition,
  itemId: ItemId,
  target: BuildingState | undefined,
  targetIsHub: boolean,
  receiverOpen: boolean,
  compiledContent: CompiledSimulationContent
): TransferRejectionReason | null {
  if (targetIsHub) return null;
  if (!target || !isTransportReceiver(target)) {
    return "no-receiver";
  }
  if (target.kind === "splitter-four-phase") {
    const portId = fourPhaseInputPortAt(
      sourcePosition,
      target,
      compiledContent
    );
    if (!portId) return "wrong-input-side";
    return fourPhaseInputItem(target, portId)
      ? "target-full"
      : null;
  }
  if (target.kind === "tuner" && isBufferedTuner(target)) {
    if (!entersReceiverInput(sourcePosition, target, compiledContent)) {
      return "wrong-input-side";
    }
    const recipe = target.selectedRecipeId
      ? findProcessorRecipeById(
          compiledContent,
          target.buildingId,
          target.selectedRecipeId
        )
      : null;
    if (!recipe?.input.some((stack) => stack.itemId === itemId)) {
      return "unsupported-item";
    }
    return bufferedTunerAccepts(target, itemId, recipe)
      ? null
      : "target-full";
  }
  if (!receiverOpen) return "target-full";
  if (target.kind === "belt") return null;

  if (!entersReceiverInput(sourcePosition, target, compiledContent)) {
    return "wrong-input-side";
  }
  if (target.kind === "splitter") return null;
  const recipe = findProcessorRecipe(
    compiledContent,
    target.buildingId
  );
  if (!recipe || itemId !== recipe.inputItemId) {
    return "unsupported-item";
  }
  return null;
}

export function staticTransferConnectionStatus(
  sourcePosition: GridPosition,
  target: BuildingState | undefined,
  targetIsHub: boolean,
  receiverOpen: boolean,
  compiledContent: CompiledSimulationContent
): PlacementPortConnectionStatus {
  if (targetIsHub) return "connectable";
  if (!target || !isTransportReceiver(target)) {
    return target ? "incompatible" : "empty";
  }
  if (target.kind === "splitter-four-phase") {
    const portId = fourPhaseInputPortAt(
      sourcePosition,
      target,
      compiledContent
    );
    if (!portId) return "wrong-input-side";
    return fourPhaseInputItem(target, portId)
      ? "full"
      : "connectable";
  }
  if (!receiverOpen) return "full";
  if (target.kind === "belt") return "connectable";
  if (!entersReceiverInput(sourcePosition, target, compiledContent)) {
    return "wrong-input-side";
  }
  return target.kind === "splitter"
    ? "connectable"
    : "unverified";
}

export function isReceiverOpen(
  building: BuildingState
): boolean {
  if (building.kind === "splitter-four-phase") {
    return !building.inputLeftItem || !building.inputRightItem;
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return building.selectedRecipeId !== null;
  }
  return isTransportReceiver(building) && !building.item;
}

export function isTransportReceiver(
  building: BuildingState
): building is Extract<
  BuildingState,
  { readonly kind: "belt" | "tuner" | "splitter" | "splitter-four-phase" }
> {
  return (
    building.kind === "belt" ||
    building.kind === "tuner" ||
    building.kind === "splitter" ||
    building.kind === "splitter-four-phase"
  );
}

export function outputTargetPosition(
  source: BuildingState,
  compiledContent: CompiledSimulationContent
): GridPosition {
  if (source.kind === "splitter" || source.kind === "splitter-four-phase") {
    throw new Error(
      "Multiple-output buildings require an explicit output port"
    );
  }
  return singleOutputPort(source, compiledContent).position;
}

export function outputSourcePosition(
  source: BuildingState,
  compiledContent: CompiledSimulationContent
): GridPosition {
  if (source.kind === "splitter" || source.kind === "splitter-four-phase") {
    throw new Error(
      "Multiple-output buildings require an explicit output port"
    );
  }
  const definition = requireSimBuildingDefinition(
    compiledContent,
    source.buildingId,
    "transport-output-source"
  );
  const output = singleOutputPort(source, compiledContent);
  return resolveBuildingPortSourceCell(
    definition,
    source.position,
    source.direction,
    output.portId
  ) ?? { ...source.position };
}

function singleOutputPort(
  source: Exclude<
    BuildingState,
    { readonly kind: "splitter" | "splitter-four-phase" }
  >,
  compiledContent: CompiledSimulationContent
) {
  const definition = requireSimBuildingDefinition(
    compiledContent,
    source.buildingId,
    "transport-output-target"
  );
  const outputs = resolveBuildingPortTargets(
    definition,
    source.position,
    source.direction
  ).filter((port) => port.kind === "output");
  if (outputs.length !== 1) {
    throw new Error(
      `Building ${source.buildingId} must expose exactly one output port`
    );
  }
  return outputs[0]!;
}

function entersReceiverInput(
  sourcePosition: GridPosition,
  target: Extract<
    BuildingState,
    { readonly kind: "tuner" | "splitter" }
  >,
  compiledContent: CompiledSimulationContent
): boolean {
  const definition = compiledContent.buildingDefinitionById.get(
    target.buildingId
  );
  if (!definition) return false;
  return resolveBuildingPortTargets(
    definition,
    target.position,
    target.direction
  ).some((port) =>
    port.kind === "input" &&
    port.position.x === sourcePosition.x &&
    port.position.y === sourcePosition.y
  );
}

export function fourPhaseInputPortAt(
  sourcePosition: GridPosition,
  target: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  compiledContent: CompiledSimulationContent
): "input.left" | "input.right" | null {
  const definition = compiledContent.buildingDefinitionById.get(
    target.buildingId
  );
  if (!definition) return null;
  const port = resolveBuildingPortTargets(
    definition,
    target.position,
    target.direction
  ).find((candidate) =>
    candidate.kind === "input" &&
    candidate.position.x === sourcePosition.x &&
    candidate.position.y === sourcePosition.y
  );
  return port?.portId === "input.left" || port?.portId === "input.right"
    ? port.portId
    : null;
}

export function acceptTransportInput(
  sourcePosition: GridPosition,
  target: Exclude<
    Extract<BuildingState, { readonly kind: "belt" | "tuner" | "splitter" | "splitter-four-phase" }>,
    never
  >,
  item: import("../domain/simulation-model").ItemState,
  compiledContent: CompiledSimulationContent
): void {
  // Tick write-set items are double-buffered from committed state.
  item.progress = 0;
  if (target.kind === "tuner" && isBufferedTuner(target)) {
    target.inputBuffer.push(item);
    target.processingTicks = 0;
    return;
  }
  if (target.kind !== "splitter-four-phase") {
    target.item = item;
    if (target.kind === "tuner") target.processingTicks = 0;
    return;
  }
  const portId = fourPhaseInputPortAt(
    sourcePosition,
    target,
    compiledContent
  );
  if (!portId || fourPhaseInputItem(target, portId)) {
    throw new Error("Four-phase splitter input changed during transfer");
  }
  if (portId === "input.left") target.inputLeftItem = item;
  else target.inputRightItem = item;
}

function fourPhaseInputItem(
  target: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  portId: "input.left" | "input.right"
) {
  return portId === "input.left"
    ? target.inputLeftItem
    : target.inputRightItem;
}

export function outputEdgeTarget(
  position: GridPosition,
  building: BuildingState | undefined,
  isHub: boolean
): OutputEdgeTarget {
  if (isHub) return { kind: "hub", position };
  if (!building) return { kind: "empty", position };
  return {
    kind: "building",
    position: { ...position },
    buildingId: building.buildingId,
    runtimeKind: building.kind
  };
}
