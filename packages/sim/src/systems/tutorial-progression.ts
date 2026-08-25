import type {
  BuildingCounts,
  DeliveredByItem,
  SimulationContent,
  TutorialAction
} from "../domain/simulation-model";
import { tutorialActionKey } from "../domain/simulation-model";
import type { ProgressionRuntimeState } from "../domain/runtime-state";

export interface TutorialProgressionInputs {
  readonly deliveredByItem: DeliveredByItem;
  readonly buildingCounts: BuildingCounts;
  readonly completedTechnologyIds: readonly `technology.${string}`[];
}

export function recordTutorialAction(
  state: ProgressionRuntimeState,
  action: TutorialAction
): void {
  const key = tutorialActionKey(action);
  if (
    state.tutorialFacts.some(
      (candidate) => tutorialActionKey(candidate) === key
    )
  ) {
    return;
  }
  state.tutorialFacts.push({ ...action });
  state.tutorialFacts.sort((first, second) =>
    tutorialActionKey(first).localeCompare(
      tutorialActionKey(second)
    )
  );
}

export function advanceTutorial(
  state: ProgressionRuntimeState,
  content: SimulationContent,
  inputs: TutorialProgressionInputs
): void {
  let safety = content.tutorialSteps.length;
  while (
    safety > 0 &&
    tutorialConditionMet(state, content, inputs)
  ) {
    safety -= 1;
    const index = content.tutorialSteps.findIndex(
      (step) => step.id === state.tutorialStepId
    );
    if (
      index < 0 ||
      index >= content.tutorialSteps.length - 1
    ) {
      return;
    }
    state.tutorialStepId = requiredTutorialStep(
      content,
      index + 1
    );
  }
}

function tutorialConditionMet(
  state: ProgressionRuntimeState,
  content: SimulationContent,
  inputs: TutorialProgressionInputs
): boolean {
  const step = content.tutorialSteps.find(
    (candidate) => candidate.id === state.tutorialStepId
  );
  if (!step) {
    throw new Error(
      `Unknown tutorial step ${state.tutorialStepId}`
    );
  }
  const completion = step.completion;
  if (completion.kind === "none") return false;
  if (completion.kind === "tutorial.fact") {
    const expected = tutorialActionKey(completion.fact);
    return state.tutorialFacts.some(
      (action) => tutorialActionKey(action) === expected
    );
  }
  if (completion.kind === "building.count") {
    return (
      (inputs.buildingCounts[completion.buildingId] ?? 0) >=
      completion.amount
    );
  }
  if (completion.kind === "delivery.total") {
    return (
      deliveredCount(
        completion.itemId,
        inputs.deliveredByItem
      ) >= completion.amount
    );
  }
  if (completion.kind === "content.unlocked") {
    return state.unlockedContentIds.has(completion.contentId);
  }
  if (completion.kind === "technology.completed") {
    return inputs.completedTechnologyIds.includes(
      completion.technologyId
    );
  }
  return state.completedObjectiveIds.has(
    completion.objectiveId
  );
}

function requiredTutorialStep(
  content: SimulationContent,
  index: number
): string {
  const step = content.tutorialSteps[index]?.id;
  if (!step) {
    throw new Error("Simulation content needs tutorial steps");
  }
  return step;
}

function deliveredCount(
  itemId: string,
  delivered: DeliveredByItem
): number {
  const value = delivered[itemId];
  if (value === undefined) {
    throw new Error(`Missing tutorial delivery count for ${itemId}`);
  }
  return value;
}
