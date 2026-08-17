import {
  tutorialActionKey,
  type ObjectiveId,
  type SimulationContent,
  type TutorialAction,
  type TutorialStepId
} from "../domain/simulation-model";
import { compileSimulationContent } from "../domain/simulation-content";
import type { SavedProgressionState } from "./save-schema";
import { validateTutorialAction } from "./save-tutorial-validation";
import {
  isRecord,
  requireArray,
  requireNonNegativeInteger
} from "./save-value-validation";

export function validateProgression(
  value: unknown,
  content: SimulationContent
): SavedProgressionState {
  if (!isRecord(value)) {
    throw new Error("Invalid progression");
  }
  const objectiveIds = new Set(
    content.objectives.map((objective) => objective.id)
  );
  if (
    typeof value.currentObjectiveId !== "string" ||
    !objectiveIds.has(value.currentObjectiveId)
  ) {
    throw new Error("Unknown current objective");
  }
  const completedObjectiveIds = uniqueKnownIds(
    requireArray(
      value.completedObjectiveIds,
      "completedObjectiveIds"
    ),
    objectiveIds,
    "completed objective"
  ) as ObjectiveId[];
  validateObjectiveSequence(
    value.currentObjectiveId,
    completedObjectiveIds,
    content
  );
  const unlockedContentIds = validateUnlockedContentIds(
    requireArray(
      value.unlockedContentIds,
      "unlockedContentIds"
    ),
    completedObjectiveIds,
    content
  );
  const tutorialStepIds = new Set(
    content.tutorialSteps.map((step) => step.id)
  );
  if (
    typeof value.tutorialStepId !== "string" ||
    !tutorialStepIds.has(value.tutorialStepId)
  ) {
    throw new Error("Unknown tutorial step");
  }

  const sustainedObjectiveIds = new Set(
    content.objectives
      .filter(
        (objective) =>
          objective.kind === "delivery.sustained-rate"
      )
      .map((objective) => objective.id)
  );
  const seenSustainedObjectiveIds = new Set<string>();
  const sustainedObjectives = requireArray(
    value.sustainedObjectives,
    "sustainedObjectives"
  ).map((rawState) => {
    if (!isRecord(rawState)) {
      throw new Error("Invalid sustained objective");
    }
    const objective = content.objectives.find(
      (candidate) =>
        candidate.id === rawState.objectiveId &&
        candidate.kind === "delivery.sustained-rate"
    );
    if (!objective) {
      throw new Error(
        `Unknown sustained objective ${String(
          rawState.objectiveId
        )}`
      );
    }
    if (seenSustainedObjectiveIds.has(objective.id)) {
      throw new Error(
        `Duplicate sustained objective ${objective.id}`
      );
    }
    seenSustainedObjectiveIds.add(objective.id);
    return {
      objectiveId: objective.id,
      qualifiedTicks: requireNonNegativeInteger(
        rawState.qualifiedTicks,
        "qualified ticks"
      ),
      graceTicks: requireNonNegativeInteger(
        rawState.graceTicks,
        "grace ticks"
      )
    };
  });
  for (const objectiveId of sustainedObjectiveIds) {
    if (!seenSustainedObjectiveIds.has(objectiveId)) {
      throw new Error(
        `Missing sustained objective ${objectiveId}`
      );
    }
  }
  sustainedObjectives.sort((first, second) =>
    first.objectiveId.localeCompare(second.objectiveId)
  );

  const compiledContent = compileSimulationContent(content);
  const tutorialFactsByKey = new Map<string, TutorialAction>();
  for (const rawAction of requireArray(
    value.tutorialFacts,
    "tutorialFacts"
  )) {
    const action = validateTutorialAction(
      rawAction,
      content,
      compiledContent
    );
    tutorialFactsByKey.set(tutorialActionKey(action), action);
  }
  return {
    currentObjectiveId: value.currentObjectiveId as ObjectiveId,
    completedObjectiveIds,
    unlockedContentIds,
    tutorialStepId: value.tutorialStepId as TutorialStepId,
    tutorialFacts: [...tutorialFactsByKey.entries()]
      .sort(([first], [second]) => first.localeCompare(second))
      .map(([, action]) => action),
    sustainedObjectives
  };
}

function validateObjectiveSequence(
  currentObjectiveId: string,
  completedObjectiveIds: readonly ObjectiveId[],
  content: SimulationContent
): void {
  const completed = new Set(completedObjectiveIds);
  let foundIncomplete = false;
  for (const objective of content.objectives) {
    if (completed.has(objective.id)) {
      if (foundIncomplete) {
        throw new Error(
          "Completed objectives do not form a progression prefix"
        );
      }
    } else {
      foundIncomplete = true;
    }
  }
  const expectedCurrentObjectiveId =
    content.objectives.find(
      (objective) => !completed.has(objective.id)
    )?.id ??
    content.objectives[content.objectives.length - 1]?.id;
  if (currentObjectiveId !== expectedCurrentObjectiveId) {
    throw new Error(
      `Current objective ${currentObjectiveId} does not match progression`
    );
  }
}

function validateUnlockedContentIds(
  values: readonly unknown[],
  completedObjectiveIds: readonly ObjectiveId[],
  content: SimulationContent
): string[] {
  const actual = uniqueStrings(
    values,
    "unlocked content",
    true
  );
  const completed = new Set(completedObjectiveIds);
  const expected = new Set(
    content.initiallyUnlockedContentIds
  );
  for (const unlock of content.unlocks) {
    if (!completed.has(unlock.afterObjectiveId)) continue;
    for (const contentId of unlock.grantedContentIds) {
      expected.add(contentId);
    }
  }
  const actualSet = new Set(actual);
  for (const contentId of actual) {
    if (!expected.has(contentId)) {
      throw new Error(`Unexpected unlocked content ${contentId}`);
    }
  }
  for (const contentId of expected) {
    if (!actualSet.has(contentId)) {
      throw new Error(`Missing unlocked content ${contentId}`);
    }
  }
  return [...expected].sort();
}

function uniqueKnownIds(
  values: readonly unknown[],
  known: ReadonlySet<string>,
  label: string
): string[] {
  const unique = uniqueStrings(values, label, true);
  for (const value of unique) {
    if (!known.has(value)) {
      throw new Error(`Unknown ${label} ${value}`);
    }
  }
  return unique;
}

function uniqueStrings(
  values: readonly unknown[],
  label: string,
  rejectDuplicates: boolean
): string[] {
  const strings = values.map((value) => {
    if (typeof value !== "string") {
      throw new Error(`Invalid ${label}`);
    }
    return value;
  });
  if (rejectDuplicates) {
    const seen = new Set<string>();
    for (const value of strings) {
      if (seen.has(value)) {
        throw new Error(`${label} duplicates ${value}`);
      }
      seen.add(value);
    }
  }
  return [...new Set(strings)].sort();
}
