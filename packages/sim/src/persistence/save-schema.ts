import type {
  BuildingOperatingState,
  BuildingState,
  DeliveredByItem,
  DeliveryRecord,
  GridPosition,
  ObjectiveId,
  TransferRejection,
  TutorialAction,
  TutorialStepId
} from "../domain/simulation-model";

export const CURRENT_SAVE_SCHEMA_VERSION = 7 as const;

export interface SavedBuildingRuntimeState {
  readonly position: GridPosition;
  readonly blockedTicks: number;
  readonly operatingState: BuildingOperatingState;
  readonly stateSinceTick: number;
  readonly lastRejection: TransferRejection | null;
  readonly outputTicks: readonly number[];
}

export interface SavedSustainedObjectiveState {
  readonly objectiveId: ObjectiveId;
  readonly qualifiedTicks: number;
  readonly graceTicks: number;
}

export interface SavedProgressionState {
  readonly currentObjectiveId: ObjectiveId;
  readonly completedObjectiveIds: readonly ObjectiveId[];
  readonly unlockedContentIds: readonly string[];
  readonly tutorialStepId: TutorialStepId;
  readonly tutorialFacts: readonly TutorialAction[];
  readonly sustainedObjectives: readonly SavedSustainedObjectiveState[];
}

export interface SaveGameV7 {
  readonly schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION;
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly seed: number;
  readonly tick: number;
  readonly fractionalTicks: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly nextItemId: number;
  readonly buildings: readonly BuildingState[];
  readonly deliveryRecords: readonly DeliveryRecord[];
  readonly buildingRuntime: readonly SavedBuildingRuntimeState[];
  readonly progression: SavedProgressionState;
}

export type SaveGame = SaveGameV7;
