import type {
  BuildingCounts,
  BuildingState,
  DeliveredByItem,
  DeliveryRecord,
  DomainEvent,
  GridPosition,
  ItemId,
  SimulationContent
} from "../domain/simulation-model";
import {
  findProcessorRecipe,
  findProcessorRecipeById,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import type {
  BuildingRuntimeState,
  ProgressionRuntimeState
} from "../domain/runtime-state";
import { positionKey } from "../world/world-query";
import {
  DeliveryStatisticsRing
} from "./delivery-statistics";
import {
  applyTransferInputSuccess,
  applyTransferInputRejection,
  applyTransferRejection,
  applyTransferSuccess,
  recordBuildingOutput,
  recordRecentSplitterBranchAttempt,
  updateBuildingDiagnostics
} from "./diagnostic-system";
import {
  commitExtractorAdvance
} from "./extraction-system";
import type {
  ExtractionStagePlan
} from "./extraction-stage-planning";
import { advanceBufferedTuner, advanceTuner } from "./processing-system";
import { evaluateProgression } from "./progression-system";
import {
  advanceTransportProgress,
  runTransferStage,
  type SplitterTransferStageResult,
  type TransportTopology
} from "./transport-system";
import type { TransportDeliveryCandidate } from "../domain/civilization-logistics-bridge-contract";

interface SimulationStepContext {
  readonly seed: number;
  readonly tick: number;
  readonly orderedBuildings: readonly BuildingState[];
  readonly buildingAt: (
    position: GridPosition
  ) => BuildingState | null;
  readonly runtimeByPosition: Map<
    string,
    BuildingRuntimeState
  >;
  readonly orderedRuntime: readonly BuildingRuntimeState[];
  readonly buildingCounts: BuildingCounts;
  readonly transportTopology: TransportTopology;
  /** Ordered sources which can physically transfer during this tick. */
  readonly transportSourceIndexes?: readonly number[];
  readonly content: SimulationContent;
  readonly beltProgressPerTick: number;
  readonly compiledContent: CompiledSimulationContent;
  readonly progression: ProgressionRuntimeState;
  readonly nextItemId: number;
  readonly extractionPlan: ExtractionStagePlan;
  readonly deliveryStatistics: DeliveryStatisticsRing;
  readonly deliveredByItem: DeliveredByItem;
  readonly completedTechnologyIds: readonly `technology.${string}`[];
  /** Physical indexes whose diagnostics may change during this tick. */
  readonly diagnosticBuildingIndexes?: readonly number[];
  readonly emit: (event: DomainEvent) => void;
  readonly onDelivery: (
    itemId: ItemId,
    candidate?: TransportDeliveryCandidate
  ) => boolean | void;
}

export interface SimulationStepResult {
  readonly nextItemId: number;
}

export function runSimulationStep(
  context: SimulationStepContext
): SimulationStepResult {
  let nextItemId = context.nextItemId;
  let extractionIndex = 0;

  for (const building of context.orderedBuildings) {
    if (building.kind === "extractor") {
      const planned =
        context.extractionPlan.entries[extractionIndex];
      if (
        !planned ||
        planned.building !== building ||
        planned.nextItemId !== nextItemId
      ) {
        throw new Error(
          "Extraction stage plan does not match building order"
        );
      }
      extractionIndex += 1;
      const result = commitExtractorAdvance(
        building,
        planned.advance,
        planned.nextItemId
      );
      nextItemId = result.nextItemId;
      for (const extracted of result.extractedItems) {
        recordBuildingOutput(
          requiredRuntime(context, building),
          context.tick
        );
        context.emit({
          type: "item.extracted",
          buildingId: building.buildingId,
          itemId: extracted.itemId,
          position: { ...building.position }
        });
      }
    }
    if (building.kind === "tuner") {
      if (isBufferedTuner(building)) {
        advanceBufferedProcessing(context, building);
      } else {
        advanceProcessing(
          context,
          building,
          requiredProcessorRecipe(
            context.compiledContent,
            building.buildingId
          )
        );
      }
    } else if (
      (building.kind === "belt" ||
        building.kind === "splitter" ||
        building.kind === "splitter-four-phase") &&
      (building.kind === "splitter-four-phase"
        ? building.inputLeftItem || building.inputRightItem
        : building.item)
    ) {
      advanceTransportProgress(building, context.beltProgressPerTick);
    }
  }
  if (
    extractionIndex !== context.extractionPlan.entries.length ||
    nextItemId !== context.extractionPlan.nextItemId
  ) {
    throw new Error("Extraction stage plan was not fully committed");
  }

  const splitterResults = runTransferStage(
    context.orderedBuildings,
    context.compiledContent,
    (kind, sourceIndex, targetIndex, itemKind, reason, candidate) => {
      const source = context.orderedBuildings[sourceIndex];
      const sourceRuntime = context.orderedRuntime[sourceIndex];
      if (!source || !sourceRuntime) {
        throw new Error(
          "Transfer source is missing from the ordered topology"
        );
      }
      const target =
        targetIndex === null
          ? null
          : context.orderedBuildings[targetIndex] ?? null;
      const targetRuntime =
        targetIndex === null
          ? null
          : context.orderedRuntime[targetIndex] ?? null;
      if (kind === "rejected") {
        if (!reason) {
          throw new Error(
            "Rejected transfer requires a rejection reason"
          );
        }
        applyTransferRejection(
          source.position,
          target?.position ?? null,
          target?.buildingId ?? null,
          sourceRuntime,
          targetRuntime,
          itemKind,
          reason,
          context.tick,
          context.emit,
          context.content
        );
        return;
      }
      if (kind === "delivered") {
        const accepted = context.onDelivery(itemKind, candidate);
        if (accepted === false) return false;
      }
      applyTransferSuccess(sourceRuntime);
      if (targetRuntime) {
        applyTransferInputSuccess(targetRuntime);
      }
      return true;
    },
    context.transportTopology,
    context.transportSourceIndexes
  );
  applySplitterTransferResults(context, splitterResults);

  updateBuildingDiagnostics(
    context.seed,
    context.tick,
    context.orderedBuildings,
    context.buildingAt,
    context.orderedRuntime,
    context.content,
    context.compiledContent,
    context.emit,
    context.diagnosticBuildingIndexes
  );
  evaluateProgression(
    context.progression,
    context.content,
    {
      deliveredByItem: context.deliveredByItem,
      deliveryRatePerMinuteByItem: context.deliveryStatistics.rates(
        context.content
      ),
      buildingCounts: context.buildingCounts,
      completedTechnologyIds: context.completedTechnologyIds
    },
    context.emit
  );
  return { nextItemId };
}

function advanceBufferedProcessing(
  context: SimulationStepContext,
  building: Extract<BuildingState, { readonly kind: "tuner" }> & {
    selectedRecipeId: string | null;
    activeRecipeId: string | null;
    inputBuffer: import("../domain/simulation-model").ItemState[];
    activeInputItems: import("../domain/simulation-model").ItemState[];
    outputQueue: import("../domain/simulation-model").ItemState[];
  }
): void {
  const selectedRecipe = building.selectedRecipeId
    ? findProcessorRecipeById(
        context.compiledContent,
        building.buildingId,
        building.selectedRecipeId
      )
    : null;
  const activeRecipe = building.activeRecipeId
    ? findProcessorRecipeById(
        context.compiledContent,
        building.buildingId,
        building.activeRecipeId
      )
    : null;
  if (building.activeRecipeId && !activeRecipe) {
    throw new Error(
      `Buffered processor ${building.buildingId} has invalid active recipe`
    );
  }
  const result = advanceBufferedTuner(
    building,
    selectedRecipe,
    activeRecipe
  );
  if (result.started && result.recipe) {
    context.emit({
      type: "recipe.started",
      buildingId: building.buildingId,
      recipeId: result.recipe.id,
      position: { ...building.position }
    });
  }
  if (result.completed && result.recipe) {
    recordBuildingOutput(requiredRuntime(context, building), context.tick);
    context.emit({
      type: "recipe.completed",
      buildingId: building.buildingId,
      recipeId: result.recipe.id,
      position: { ...building.position }
    });
  }
}

function applySplitterTransferResults(
  context: SimulationStepContext,
  results: readonly SplitterTransferStageResult[]
): void {
  for (const result of results) {
    const source = context.orderedBuildings[result.sourceIndex];
    const sourceRuntime =
      context.orderedRuntime[result.sourceIndex];
    if (
      !source ||
      (source.kind !== "splitter" &&
        source.kind !== "splitter-four-phase") ||
      !sourceRuntime
    ) {
      throw new Error(
        "Splitter transfer result has no matching source"
      );
    }

    for (const attempt of result.attempts) {
      recordRecentSplitterBranchAttempt(sourceRuntime, {
        portId: attempt.portId,
        ...(attempt.inputPortId
          ? { inputPortId: attempt.inputPortId }
          : {}),
        tick: context.tick,
        itemId: attempt.itemId ?? result.itemId,
        targetPosition: { ...attempt.targetPosition },
        outcome:
          attempt.outcome === "rejected"
            ? "rejected"
            : "accepted",
        reason: attempt.reason
      });
      if (attempt.outcome !== "rejected" || !attempt.reason) {
        continue;
      }
      const target =
        attempt.targetIndex === null
          ? null
          : context.orderedBuildings[attempt.targetIndex] ?? null;
      const targetRuntime =
        attempt.targetIndex === null
          ? null
          : context.orderedRuntime[attempt.targetIndex] ?? null;
      applyTransferInputRejection(
        attempt.sourcePosition ?? source.position,
        target?.position ?? null,
        target?.buildingId ?? null,
        targetRuntime,
        attempt.itemId ?? result.itemId,
        attempt.reason,
        context.tick,
        context.emit
      );
    }

    const success = result.attempts.find(
      (attempt) => attempt.outcome !== "rejected"
    );
    if (!success) {
      sourceRuntime.blockedTicks = result.attempts.some(
        (attempt) =>
          attempt.reason !== null &&
          attempt.reason !== "no-receiver"
      )
        ? sourceRuntime.blockedTicks + 1
        : 0;
      continue;
    }

    sourceRuntime.blockedTicks = 0;
    recordBuildingOutput(sourceRuntime, context.tick);
    if (success.targetIndex !== null) {
      const targetRuntime =
        context.orderedRuntime[success.targetIndex];
      if (!targetRuntime) {
        throw new Error(
          "Splitter transfer target runtime is missing"
        );
      }
      applyTransferInputSuccess(targetRuntime);
    }
  }
}

function advanceProcessing(
  context: SimulationStepContext,
  building: Extract<
    BuildingState,
    { readonly kind: "tuner" }
  >,
  recipe: SimulationContent["recipes"][number]
): void {
  const result = advanceTuner(building, recipe);
  if (result.started) {
    context.emit({
      type: "recipe.started",
      buildingId: building.buildingId,
      recipeId: recipe.id,
      position: { ...building.position }
    });
  }
  if (result.completed) {
    recordBuildingOutput(
      requiredRuntime(context, building),
      context.tick
    );
    context.emit({
      type: "recipe.completed",
      buildingId: building.buildingId,
      recipeId: recipe.id,
      position: { ...building.position }
    });
  }
}

function requiredRuntime(
  context: SimulationStepContext,
  building: BuildingState
): BuildingRuntimeState {
  const runtime = context.runtimeByPosition.get(
    positionKey(building.position)
  );
  if (!runtime) {
    throw new Error(
      `Missing building runtime at ${positionKey(
        building.position
      )}`
    );
  }
  return runtime;
}

function requiredProcessorRecipe(
  compiledContent: CompiledSimulationContent,
  buildingId: BuildingState["buildingId"]
) {
  const recipe = findProcessorRecipe(
    compiledContent,
    buildingId
  );
  if (!recipe) {
    throw new Error(
      `Simulation content needs a recipe for ${buildingId}`
    );
  }
  return recipe;
}

/** Clones generic physical-step state into the tick-owned draft. */
export function cloneSimulationRuntime(runtime: BuildingRuntimeState): BuildingRuntimeState {
  const copy: BuildingRuntimeState = {
    ...runtime,
    position: { ...runtime.position },
    lastRejection: runtime.lastRejection
      ? { ...runtime.lastRejection, otherPosition: runtime.lastRejection.otherPosition ? { ...runtime.lastRejection.otherPosition } : null }
      : null,
    outputTicks: [...runtime.outputTicks]
  };
  if (runtime.recentSplitterBranchAttempts) {
    copy.recentSplitterBranchAttempts = Object.fromEntries(
      Object.entries(runtime.recentSplitterBranchAttempts).map(([key, value]) => [key, value ? { ...value } : value])
    );
  }
  return copy;
}

export function cloneSimulationProgression(progression: ProgressionRuntimeState): ProgressionRuntimeState {
  return {
    currentObjectiveId: progression.currentObjectiveId,
    completedObjectiveIds: new Set(progression.completedObjectiveIds),
    unlockedContentIds: new Set(progression.unlockedContentIds),
    tutorialStepId: progression.tutorialStepId,
    tutorialFacts: progression.tutorialFacts.map((fact) => ({ ...fact })),
    sustainedObjectives: new Map([...progression.sustainedObjectives.entries()].map(([key, value]) => [key, { ...value }]))
  };
}
