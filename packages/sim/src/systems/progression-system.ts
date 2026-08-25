import type {
  BuildingCounts,
  DeliveredByItem,
  DomainEvent,
  ItemId,
  SimulationContent
} from "../domain/simulation-model";
import type {
  ProgressionRuntimeState,
  SustainedObjectiveRuntimeState
} from "../domain/runtime-state";
import {
  advanceTutorial,
  recordTutorialAction
} from "./tutorial-progression";
export { progressionSnapshot } from "./progression-snapshot";

export { recordTutorialAction };

export interface ProgressionInputs {
  readonly deliveredByItem: DeliveredByItem;
  readonly deliveryRatePerMinuteByItem: DeliveredByItem;
  readonly buildingCounts: BuildingCounts;
  readonly completedTechnologyIds: readonly `technology.${string}`[];
}

export function createInitialProgression(
  content: SimulationContent
): ProgressionRuntimeState {
  const firstObjective = requiredObjective(content, 0);
  return {
    currentObjectiveId: firstObjective.id,
    completedObjectiveIds: new Set(),
    unlockedContentIds: new Set(
      content.initiallyUnlockedContentIds
    ),
    tutorialStepId: requiredTutorialStep(content, 0),
    tutorialFacts: [],
    sustainedObjectives: createSustainedObjectiveStates(content)
  };
}

export function evaluateProgression(
  state: ProgressionRuntimeState,
  content: SimulationContent,
  inputs: ProgressionInputs,
  emit: (event: DomainEvent) => void
): void {
  const objective = content.objectives.find(
    (candidate) =>
      candidate.id === state.currentObjectiveId
  );
  if (!objective) {
    throw new Error(
      `Unknown current objective ${state.currentObjectiveId}`
    );
  }

  if (!state.completedObjectiveIds.has(objective.id)) {
    if (objective.kind === "delivery.total") {
      const count = deliveredCount(
        objective.itemId,
        inputs.deliveredByItem
      );
      if (count >= objective.amount) {
        completeObjective(state, objective.id, emit);
      }
    } else {
      const runtime = requiredSustainedState(
        state,
        objective.id
      );
      const rate = deliveredCount(
        objective.itemId,
        inputs.deliveryRatePerMinuteByItem
      );
      if (rate >= objective.perMinute) {
        if (
          runtime.qualifiedTicks === 0 &&
          runtime.graceTicks === 0
        ) {
          emit({
            type: "objective.rate-qualified",
            objectiveId: objective.id
          });
        } else if (runtime.graceTicks > 0) {
          emit({
            type: "objective.rate-recovered",
            objectiveId: objective.id
          });
        }
        runtime.qualifiedTicks += 1;
        runtime.graceTicks = 0;
      } else if (runtime.qualifiedTicks > 0) {
        if (runtime.graceTicks === 0) {
          emit({
            type: "objective.rate-grace-started",
            objectiveId: objective.id
          });
        }
        runtime.graceTicks += 1;
        if (runtime.graceTicks > objective.graceTicks) {
          runtime.qualifiedTicks = 0;
          runtime.graceTicks = 0;
          emit({
            type: "objective.rate-reset",
            objectiveId: objective.id
          });
        }
      }
      if (runtime.qualifiedTicks >= objective.durationTicks) {
        completeObjective(state, objective.id, emit);
      }
    }
  }

  applyUnlocks(state, content, emit);
  state.currentObjectiveId = currentObjectiveId(state, content);
  advanceTutorial(state, content, inputs);
}

function applyUnlocks(
  state: ProgressionRuntimeState,
  content: SimulationContent,
  emit?: (event: DomainEvent) => void
): void {
  for (const unlock of content.unlocks) {
    if (!state.completedObjectiveIds.has(unlock.afterObjectiveId)) {
      continue;
    }
    const newlyGranted = unlock.grantedContentIds.filter(
      (contentId) => !state.unlockedContentIds.has(contentId)
    );
    for (const contentId of newlyGranted) {
      state.unlockedContentIds.add(contentId);
    }
    if (newlyGranted.length > 0 && emit) {
      emit({
        type: "content.unlocked",
        unlockId: unlock.id,
        grantedContentIds: newlyGranted
      });
    }
  }
}

function completeObjective(
  state: ProgressionRuntimeState,
  objectiveId: string,
  emit: (event: DomainEvent) => void
): void {
  state.completedObjectiveIds.add(objectiveId);
  emit({ type: "objective.completed", objectiveId });
}

function currentObjectiveId(
  state: ProgressionRuntimeState,
  content: SimulationContent
): string {
  return (
    content.objectives.find(
      (objective) =>
        !state.completedObjectiveIds.has(objective.id)
    ) ?? requiredObjective(content, content.objectives.length - 1)
  ).id;
}

function createSustainedObjectiveStates(
  content: SimulationContent
): Map<string, SustainedObjectiveRuntimeState> {
  return new Map(
    content.objectives
      .filter(
        (
          objective
        ): objective is Extract<
          SimulationContent["objectives"][number],
          { readonly kind: "delivery.sustained-rate" }
        > => objective.kind === "delivery.sustained-rate"
      )
      .map((objective) => [
        objective.id,
        {
          objectiveId: objective.id,
          qualifiedTicks: 0,
          graceTicks: 0
        }
      ])
  );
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

function requiredObjective(
  content: SimulationContent,
  index: number
): SimulationContent["objectives"][number] {
  const objective = content.objectives[index];
  if (!objective) throw new Error("Simulation content needs objectives");
  return objective;
}

function requiredTutorialStep(
  content: SimulationContent,
  index: number
): string {
  const step = content.tutorialSteps[index]?.id;
  if (!step) throw new Error("Simulation content needs tutorial steps");
  return step;
}
