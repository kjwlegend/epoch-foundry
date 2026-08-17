import {
  BLOCKED_OUTPUT_THRESHOLD_TICKS,
  ITEM_PROGRESS_MAX,
  REJECTION_DIAGNOSTIC_TICKS,
  type BuildingOperatingState,
  type BuildingState,
  type GridPosition,
  type SimulationContent
} from "../domain/simulation-model";
import { peekBuildingOutput } from "../domain/building-output";
import {
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  findProcessorRecipe,
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  resolveExtractorRuntimeSources
} from "../domain/extractor-source-resolution";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import {
  isHubReceiverPositionForContent
} from "../domain/hub-spatial-authority";
import {
  isTransportReceiver,
  outputTargetPosition
} from "./transport-transfer-rules";
import { isBufferedTuner } from "../domain/buffered-processor-state";

export { buildingDiagnostic } from "./building-diagnostic-projection";

export function deriveOperatingState(
  building: BuildingState,
  runtime: BuildingRuntimeState,
  buildingAt: (position: GridPosition) => BuildingState | null,
  tick: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number
): BuildingOperatingState {
  if (building.kind === "passive") return "ready";
  const rejection = activeRejection(runtime, tick);
  if (
    rejection?.reason === "wrong-input-side" ||
    rejection?.reason === "unsupported-item"
  ) {
    return "invalid-input";
  }

  const outputItem = peekBuildingOutput(building);
  if (outputItem?.progress === ITEM_PROGRESS_MAX) {
    if (
      building.kind === "splitter" ||
      building.kind === "splitter-four-phase"
    ) {
      if (
        splitterOutputTargets(building, compiledContent).every(
          (target) => {
            const targetBuilding = buildingAt(target);
            return (
              !isHubReceiverPositionForContent(target, compiledContent) &&
              (!targetBuilding ||
                !isTransportReceiver(targetBuilding))
            );
          }
        )
      ) {
        return "disconnected-output";
      }
      if (
        runtime.blockedTicks >=
        BLOCKED_OUTPUT_THRESHOLD_TICKS
      ) {
        return "blocked-output";
      }
    } else {
    const target = outputTargetPosition(building, compiledContent);
    const targetBuilding = buildingAt(target);
    if (
      !isHubReceiverPositionForContent(target, compiledContent) &&
      (!targetBuilding ||
        !isTransportReceiver(targetBuilding))
    ) {
      return "disconnected-output";
    }
    if (
      runtime.blockedTicks >=
      BLOCKED_OUTPUT_THRESHOLD_TICKS
    ) {
      return "blocked-output";
    }
    }
  }

  if (
    building.kind === "splitter" ||
    building.kind === "splitter-four-phase"
  ) {
    const item = peekBuildingOutput(building);
    if (!item) return "waiting-input";
    return item.progress < ITEM_PROGRESS_MAX
      ? "moving"
      : "ready-to-output";
  }
  if (building.kind === "tuner") {
    if (isBufferedTuner(building)) {
      if (building.outputQueue.length > 0) return "ready-to-output";
      if (building.activeRecipeId) return "processing";
      return "waiting-input";
    }
    if (!building.item) return "waiting-input";
    const recipe = findProcessorRecipe(
      compiledContent,
      building.buildingId
    );
    return building.item.itemId === recipe?.inputItemId
      ? "processing"
      : "ready-to-output";
  }
  if (building.kind === "extractor") {
    if (building.outputQueue.length > 0) {
      return "ready-to-output";
    }
    const source = resolveExtractorRuntimeSources(
      building,
      seed,
      content,
      compiledContent
    )[0];
    if (!source) {
      throw new Error(
        `${building.buildingId} has no extraction source`
      );
    }
    return sourceOperatingState(source.resourceNode.behavior);
  }
  if (!building.item) return "ready";
  return building.item.progress < ITEM_PROGRESS_MAX
    ? "moving"
    : "ready-to-output";
}

function splitterOutputTargets(
  building: Extract<
    BuildingState,
    { readonly kind: "splitter" | "splitter-four-phase" }
  >,
  compiledContent: CompiledSimulationContent
): readonly GridPosition[] {
  const definition = requireSimBuildingDefinition(
    compiledContent,
    building.buildingId,
    "operating-state.splitter"
  );
  return resolveBuildingPortTargets(
    definition,
    building.position,
    building.direction
  )
    .filter((port) => port.kind === "output")
    .map((port) => port.position);
}

function activeRejection(
  runtime: BuildingRuntimeState,
  tick: number
) {
  if (
    !runtime.lastRejection ||
    tick - runtime.lastRejection.tick >=
      REJECTION_DIAGNOSTIC_TICKS
  ) {
    return null;
  }
  return runtime.lastRejection;
}

function sourceOperatingState(
  behavior: SimulationContent["resourceNodes"][number]["behavior"]
): BuildingOperatingState {
  if (behavior === "source.renewing-batch") return "regrowing";
  if (behavior === "source.deep") return "deep-extracting";
  return "collecting";
}
