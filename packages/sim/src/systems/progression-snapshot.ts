import type {
  DeliveredByItem,
  ItemId,
  ObjectiveProgressSnapshot,
  ProgressionSnapshot,
  SimulationContent
} from "../domain/simulation-model";
import type {
  ProgressionRuntimeState,
  SustainedObjectiveRuntimeState
} from "../domain/runtime-state";
import type { ProgressionInputs } from "./progression-system";

export function progressionSnapshot(
  state: ProgressionRuntimeState,
  content: SimulationContent,
  inputs: ProgressionInputs
): ProgressionSnapshot {
  const objective =
    content.objectives.find(
      (candidate) =>
        candidate.id === state.currentObjectiveId
    ) ??
    content.objectives[content.objectives.length - 1];
  if (!objective) {
    throw new Error("Simulation content needs objectives");
  }

  return {
    currentObjectiveId: objective.id,
    completedObjectiveIds: [
      ...state.completedObjectiveIds
    ].sort(),
    unlockedContentIds: [...state.unlockedContentIds].sort(),
    tutorialStepId: state.tutorialStepId,
    currentObjective: objectiveProgress(
      objective,
      state,
      content,
      inputs
    )
  };
}

function objectiveProgress(
  objective: SimulationContent["objectives"][number],
  state: ProgressionRuntimeState,
  content: SimulationContent,
  inputs: ProgressionInputs
): ObjectiveProgressSnapshot {
  const finished = state.completedObjectiveIds.has(objective.id);
  if (objective.kind === "delivery.total") {
    return {
      id: objective.id,
      kind: objective.kind,
      itemId: objective.itemId,
      progress: deliveredCount(
        objective.itemId,
        inputs.deliveredByItem
      ),
      goal: objective.amount,
      finished
    };
  }

  const runtime = requiredSustainedState(
    state,
    objective.id
  );
  const rate = deliveredCount(
    objective.itemId,
    inputs.deliveryRatePerMinuteByItem
  );
  return {
    id: objective.id,
    kind: objective.kind,
    itemId: objective.itemId,
    progress: Math.min(
      runtime.qualifiedTicks,
      objective.durationTicks
    ),
    goal: objective.durationTicks,
    finished,
    ratePerMinute: rate,
    requiredRatePerMinute: objective.perMinute,
    qualifiedTicks: runtime.qualifiedTicks,
    graceTicks: runtime.graceTicks,
    graceLimitTicks: objective.graceTicks
  };
}

function requiredSustainedState(
  state: ProgressionRuntimeState,
  objectiveId: string
): SustainedObjectiveRuntimeState {
  const runtime = state.sustainedObjectives.get(objectiveId);
  if (!runtime) {
    throw new Error(
      `Missing sustained objective runtime state ${objectiveId}`
    );
  }
  return runtime;
}

function deliveredCount(
  itemId: ItemId,
  values: DeliveredByItem
): number {
  const value = values[itemId];
  if (value === undefined) {
    throw new Error(`Missing delivery count for ${itemId}`);
  }
  return value;
}
