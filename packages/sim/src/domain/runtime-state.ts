import type {
  BuildingOperatingState,
  GridPosition,
  ObjectiveId,
  RecentSplitterBranchAttempt,
  SplitterOutputPortId,
  TransferRejection,
  TutorialAction,
  TutorialStepId
} from "./simulation-model";

export interface BuildingRuntimeState {
  readonly position: GridPosition;
  blockedTicks: number;
  operatingState: BuildingOperatingState;
  stateSinceTick: number;
  lastRejection: TransferRejection | null;
  outputTicks: number[];
  /**
      * Bounded, presentation-only transfer evidence. It is intentionally
   * omitted by the save codec and restored empty.
   */
  recentSplitterBranchAttempts?: Partial<
    Record<SplitterOutputPortId, RecentSplitterBranchAttempt>
  >;
}

export interface SustainedObjectiveRuntimeState {
  readonly objectiveId: ObjectiveId;
  qualifiedTicks: number;
  graceTicks: number;
}

export interface ProgressionRuntimeState {
  currentObjectiveId: ObjectiveId;
  completedObjectiveIds: Set<ObjectiveId>;
  unlockedContentIds: Set<string>;
  tutorialStepId: TutorialStepId;
  tutorialFacts: TutorialAction[];
  sustainedObjectives: Map<
    ObjectiveId,
    SustainedObjectiveRuntimeState
  >;
}
