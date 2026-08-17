import type {
  BuildingRuntimeState,
  ProgressionRuntimeState
} from "../domain/runtime-state";
import { tutorialActionKey } from "../domain/simulation-model";
import type {
  SavedBuildingRuntimeState,
  SavedProgressionState
} from "./save-schema";
import { positionKey } from "../world/world-query";

export function restoreBuildingRuntime(
  states: readonly SavedBuildingRuntimeState[]
): Map<string, BuildingRuntimeState> {
  return new Map(
    states.map((state) => [
      positionKey(state.position),
      {
        position: { ...state.position },
        blockedTicks: state.blockedTicks,
        operatingState: state.operatingState,
        stateSinceTick: state.stateSinceTick,
        lastRejection: state.lastRejection
          ? {
              ...state.lastRejection,
              otherPosition: state.lastRejection.otherPosition
                ? { ...state.lastRejection.otherPosition }
                : null
            }
          : null,
        outputTicks: [...state.outputTicks],
        recentSplitterBranchAttempts: {}
      }
    ])
  );
}

export function serializeBuildingRuntime(
  states: ReadonlyMap<string, BuildingRuntimeState>
): SavedBuildingRuntimeState[] {
  return [...states.values()]
    .map((state) => ({
      position: { ...state.position },
      blockedTicks: state.blockedTicks,
      operatingState: state.operatingState,
      stateSinceTick: state.stateSinceTick,
      lastRejection: state.lastRejection
        ? {
            ...state.lastRejection,
            otherPosition: state.lastRejection.otherPosition
              ? { ...state.lastRejection.otherPosition }
              : null
          }
        : null,
      outputTicks: [...state.outputTicks]
    }))
    .sort((a, b) =>
      a.position.y === b.position.y
        ? a.position.x - b.position.x
        : a.position.y - b.position.y
    );
}

export function restoreProgression(
  saved: SavedProgressionState
): ProgressionRuntimeState {
  return {
    currentObjectiveId: saved.currentObjectiveId,
    completedObjectiveIds: new Set(
      saved.completedObjectiveIds
    ),
    unlockedContentIds: new Set(saved.unlockedContentIds),
    tutorialStepId: saved.tutorialStepId,
    tutorialFacts: saved.tutorialFacts.map((action) => ({
      ...action
    })),
    sustainedObjectives: new Map(
      saved.sustainedObjectives.map((state) => [
        state.objectiveId,
        { ...state }
      ])
    )
  };
}

export function serializeProgression(
  state: ProgressionRuntimeState
): SavedProgressionState {
  return {
    currentObjectiveId: state.currentObjectiveId,
    completedObjectiveIds: [
      ...state.completedObjectiveIds
    ].sort(),
    unlockedContentIds: [...state.unlockedContentIds].sort(),
    tutorialStepId: state.tutorialStepId,
    tutorialFacts: state.tutorialFacts
      .map((action) => ({ ...action }))
      .sort((first, second) =>
        tutorialActionKey(first).localeCompare(
          tutorialActionKey(second)
        )
      ),
    sustainedObjectives: [
      ...state.sustainedObjectives.values()
    ]
      .map((objective) => ({ ...objective }))
      .sort((a, b) =>
        a.objectiveId.localeCompare(b.objectiveId)
      )
  };
}
