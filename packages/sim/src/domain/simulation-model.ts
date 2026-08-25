import type {
  BuildingBehaviorId,
  BuildingDefinitionRuntimeKind
} from "./building-behavior-contract";

export const TICKS_PER_SECOND = 20;
export const ITEM_PROGRESS_MAX = 1_000;
export const TUNER_PROCESSING_TICKS = 40;
export const DELIVERY_RATE_WINDOW_TICKS = 400;
export const BLOCKED_OUTPUT_THRESHOLD_TICKS = 40;
export const REJECTION_DIAGNOSTIC_TICKS = 60;

export type Direction = 0 | 1 | 2 | 3;
export type BuildingRuntimeKind =
  | "belt"
  | "extractor"
  | "tuner"
  | "splitter"
  | "splitter-four-phase"
  | "passive";
export type ItemId = `item.${string}`;
export type BuildingDefinitionId = `building.${string}`;
export type ResourceNodeId = `resource-node.${string}`;
export type ExtractionGroupId = `extraction-group.${string}`;
export type ResourceSourceBehaviorId =
  | "source.continuous"
  | "source.renewing-batch"
  | "source.fixed-batch"
  | "source.deep";
export type RecipeId = string;
export type ObjectiveId = string;
export type UnlockId = string;
export type TutorialStepId = string;
export type SplitterOutputPortId =
  | "output.left"
  | "output.right";
export type SplitterInputPortId =
  | "input.left"
  | "input.right";

export interface GridPosition {
  readonly x: number;
  readonly y: number;
}

/**
 * Building-local coordinates. `right` follows the building's clockwise
 * lateral axis; positive `back` points behind its facing direction.
 */
export interface GridOffset {
  readonly right: number;
  readonly back: number;
}

export interface GridBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface ItemState {
  readonly id: number;
  readonly itemId: ItemId;
  progress: number;
}

export interface ResourceExtractionProfile {
  readonly buildingId: BuildingDefinitionId;
  readonly intervalTicks: number;
  readonly outputAmount: number;
}

export interface SimResourceNodeDefinition {
  readonly id: ResourceNodeId;
  readonly outputItemId: ItemId;
  readonly behavior: ResourceSourceBehaviorId;
  readonly extractionGroupId: ExtractionGroupId;
  readonly extractionProfiles: readonly ResourceExtractionProfile[];
  readonly revealTechnologyId?: `technology.${string}`;
  readonly revealEraId?: `era.${string}`;
  readonly unlockTechnologyId?: `technology.${string}`;
  readonly unlockEraId?: `era.${string}`;
  readonly bootstrapPolicy?: ResourceBootstrapPolicy;
}

export type ResourceBootstrapPolicy =
  | "visible-and-extractable-at-new-game"
  | "visible-locked-until-technology"
  | "hidden-until-reveal-locked-until-technology"
  | "revealed-and-extractable-after-era-transition";

export interface ResourceNodePlacement {
  readonly position: GridPosition;
  readonly resourceNodeId: ResourceNodeId;
}

export interface ResourceDistributionDefinition {
  readonly version: number;
  readonly worldBounds?: GridBounds;
  readonly generatedClusterSize?: number;
  readonly exclusionRadius: number;
  readonly densityModulo: number;
  readonly fixedPlacements: readonly ResourceNodePlacement[];
  readonly generatedResourceNodeIds: readonly ResourceNodeId[];
  readonly radialBands?: readonly ResourceDistributionBand[];
  readonly farField?: FarFieldResourceDistributionDefinition;
}

export interface FarFieldResourceDistributionDefinition {
  readonly startRadius: number;
  readonly blendWidth: number;
  readonly macroSize: number;
  readonly resourceNodeIds: readonly ResourceNodeId[];
  readonly generationVersion: number;
}

export interface ResourceDistributionBand {
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly densityModulo: number;
  readonly resourceNodeIds: readonly ResourceNodeId[];
}

export interface ResourceNodeSnapshot {
  readonly position: GridPosition;
  readonly resourceNodeId: ResourceNodeId;
  readonly extractionUnlocked?: boolean;
}

export interface ResourceSourceState {
  readonly cycleTicks: number;
}

export interface ExtractionSourceState {
  readonly position: GridPosition;
  cycleTicks: number;
}

export interface RelativePortDefinition {
  readonly id: string;
  readonly kind: "input" | "output";
  readonly side: "front" | "back" | "left" | "right" | "all";
  readonly offset: GridOffset;
}

export interface SimBuildingStats {
  readonly outputQueueCapacity?: number;
}

export interface ExtractionCoverageDefinition {
  readonly sourceCells: "anchor" | "footprint";
  readonly minSources: number;
  readonly maxSources: number;
  readonly requireSameResourceNodeId: boolean;
  readonly supportedGroupIds: readonly ExtractionGroupId[];
}

export interface SimBuildingDefinition {
  readonly id: BuildingDefinitionId;
  readonly runtimeKind: BuildingDefinitionRuntimeKind;
  readonly behavior: BuildingBehaviorId;
  readonly placeable: boolean;
  readonly footprint: readonly GridOffset[];
  readonly ports: readonly RelativePortDefinition[];
  readonly extractionCoverage?: ExtractionCoverageDefinition;
  readonly unlockTechnologyId?: `technology.${string}`;
  readonly unlockEraId?: `era.${string}`;
  readonly directional?: boolean;
  readonly rotatable?: boolean;
  readonly lightingProfileId?: `lighting-profile.${string}`;
  /** Reveals a square whose radius is measured in cells around the anchor. */
  readonly explorationRevealRadiusCells?: number;
  readonly supportedRecipeIds?: readonly RecipeId[];
  readonly buildCost?: readonly SimItemStackDefinition[];
  readonly stats: SimBuildingStats;
}

interface BuildingBase {
  readonly buildingId: BuildingDefinitionId;
  readonly kind: BuildingRuntimeKind;
  readonly position: GridPosition;
  direction: Direction;
}

interface ItemBuildingBase extends BuildingBase {
  item: ItemState | null;
}

export interface BeltBuilding extends ItemBuildingBase {
  readonly kind: "belt";
}

export interface ExtractorBuilding extends BuildingBase {
  readonly kind: "extractor";
  sourceStates: ExtractionSourceState[];
  outputQueue: ItemState[];
}

export interface TunerBuilding extends ItemBuildingBase {
  readonly kind: "tuner";
  processingTicks: number;
  /** Present for the deterministic buffered processor model. */
  selectedRecipeId?: RecipeId | null;
  activeRecipeId?: RecipeId | null;
  inputBuffer?: ItemState[];
  activeInputItems?: ItemState[];
  outputQueue?: ItemState[];
}

export interface SplitterBuilding extends ItemBuildingBase {
  readonly kind: "splitter";
  nextOutputPortId: SplitterOutputPortId;
}

export interface FourPhaseSplitterBuilding extends BuildingBase {
  readonly kind: "splitter-four-phase";
  inputLeftItem: ItemState | null;
  inputRightItem: ItemState | null;
  nextPreferredInputPortId: SplitterInputPortId;
  distributionPhaseIndex: 0 | 1 | 2 | 3;
}

export interface PassiveBuilding extends ItemBuildingBase {
  readonly kind: "passive";
  item: ItemState | null;
}

export type BuildingState =
  | BeltBuilding
  | ExtractorBuilding
  | TunerBuilding
  | SplitterBuilding
  | FourPhaseSplitterBuilding
  | PassiveBuilding;

export type DeliveredByItem = Readonly<Record<string, number>>;

export type BuildingOperatingState =
  | "ready"
  | "collecting"
  | "regrowing"
  | "deep-extracting"
  | "moving"
  | "waiting-input"
  | "processing"
  | "ready-to-output"
  | "disconnected-output"
  | "blocked-output"
  | "invalid-input";

export type TransferRejectionReason =
  | "wrong-input-side"
  | "unsupported-item"
  | "target-full"
  | "no-receiver";

export type OutputEdgeTarget =
  | {
      readonly kind: "empty";
      readonly position: GridPosition;
    }
  | {
      readonly kind: "hub";
      readonly position: GridPosition;
    }
  | {
      readonly kind: "building";
      readonly position: GridPosition;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind;
    };

export type OutputEdgeInspection =
  | {
      readonly status: "accepting";
      readonly sourcePosition: GridPosition;
      readonly itemId: ItemId;
      readonly target: Exclude<
        OutputEdgeTarget,
        { readonly kind: "empty" }
      >;
    }
  | {
      readonly status: "rejected";
      readonly sourcePosition: GridPosition;
      readonly itemId: ItemId;
      readonly target: Extract<
        OutputEdgeTarget,
        { readonly kind: "building" }
      >;
      readonly reason: Exclude<
        TransferRejectionReason,
        "no-receiver"
      >;
    }
  | {
      readonly status: "disconnected";
      readonly sourcePosition: GridPosition;
      readonly itemId: ItemId;
      readonly target:
        | Extract<
            OutputEdgeTarget,
            { readonly kind: "empty" }
          >
        | Extract<
            OutputEdgeTarget,
            { readonly kind: "building" }
          >;
      readonly reason: "no-receiver";
    }
  | {
      readonly status: "unknown";
      readonly sourcePosition: GridPosition;
      readonly itemId: null;
      readonly target: OutputEdgeTarget;
      readonly reason: "no-current-output-item";
    };

export type OutputPortInspection = OutputEdgeInspection & {
  readonly portId: string;
};

export type PlacementPortConnectionStatus =
  | "empty"
  | "connectable"
  | "full"
  | "wrong-input-side"
  | "incompatible"
  | "unverified";

export interface PlacementPortInspection {
  readonly portId: string;
  readonly kind: RelativePortDefinition["kind"];
  readonly side: RelativePortDefinition["side"];
  readonly position: GridPosition;
  readonly status: PlacementPortConnectionStatus;
  readonly neighbor: OutputEdgeTarget;
}

export interface TransferRejection {
  readonly reason: TransferRejectionReason;
  readonly tick: number;
  readonly otherPosition: GridPosition | null;
}

export interface BuildingDiagnostic {
  readonly state: BuildingOperatingState;
  readonly reason: TransferRejectionReason | null;
  readonly stateSinceTick: number;
  readonly stateDurationTicks: number;
  readonly blockedTicks: number;
  readonly lastRejection: TransferRejection | null;
  readonly recipeId: RecipeId | null;
  readonly theoreticalRatePerMinute: number | null;
  readonly currentRatePerMinute: number;
  readonly progressPermille: number;
  readonly remainingTicks: number;
}

export type SplitterBranchStatus =
  | "not-attempted"
  | "accepting"
  | "target-full"
  | "disconnected"
  | "wrong-input-side"
  | "unsupported-item";

export interface RecentSplitterBranchAttempt {
  readonly portId: SplitterOutputPortId;
  readonly inputPortId?: SplitterInputPortId;
  readonly tick: number;
  readonly itemId: ItemId;
  readonly targetPosition: GridPosition;
  readonly outcome: "accepted" | "rejected";
  readonly reason: TransferRejectionReason | null;
}

export interface SplitterBranchDiagnostic {
  readonly portId: SplitterOutputPortId;
  readonly targetPosition: GridPosition;
  readonly preferred: boolean;
  readonly status: SplitterBranchStatus;
  readonly targetKind: "empty" | "hub" | "building";
  readonly targetBuildingId: BuildingDefinitionId | null;
}

export interface BuildingPortTargetSnapshot {
  readonly portId: string;
  readonly kind: RelativePortDefinition["kind"];
  readonly side: RelativePortDefinition["side"];
  readonly position: GridPosition;
}

type BuildingSnapshotBase<TBuilding extends BuildingState> =
  TBuilding & {
    readonly diagnostic: BuildingDiagnostic;
    readonly lightingEmitter?: BuildingLightingCarrierSnapshot;
  };

export interface BuildingLightingCarrierSnapshot {
  readonly profileId: `lighting-profile.${string}`;
  readonly operationActive: true;
  readonly activationPolicy: "calendar-phase";
}

export type BuildingSnapshot =
  | BuildingSnapshotBase<BeltBuilding>
  | BuildingSnapshotBase<ExtractorBuilding>
  | BuildingSnapshotBase<TunerBuilding>
  | BuildingSnapshotBase<PassiveBuilding>
  | (BuildingSnapshotBase<SplitterBuilding> & {
      readonly resolvedFootprint: readonly GridPosition[];
      readonly portTargets: readonly BuildingPortTargetSnapshot[];
      readonly branchDiagnostics: readonly [
        SplitterBranchDiagnostic,
        SplitterBranchDiagnostic
      ];
    })
  | (BuildingSnapshotBase<FourPhaseSplitterBuilding> & {
      readonly resolvedFootprint: readonly GridPosition[];
      readonly currentPhasePreferredOutputPortId: SplitterOutputPortId;
      readonly heldItemIds: readonly [ItemId | null, ItemId | null];
      readonly portTargets: readonly BuildingPortTargetSnapshot[];
      readonly branchDiagnostics: readonly [
        SplitterBranchDiagnostic,
        SplitterBranchDiagnostic
      ];
    });

export interface DeliveryRecord {
  readonly tick: number;
  readonly itemId: ItemId;
}

export type ObjectiveProgressSnapshot =
  | {
      readonly id: ObjectiveId;
      readonly kind: "delivery.total";
      readonly itemId: ItemId;
      readonly progress: number;
      readonly goal: number;
      readonly finished: boolean;
    }
  | {
      readonly id: ObjectiveId;
      readonly kind: "delivery.sustained-rate";
      readonly itemId: ItemId;
      readonly progress: number;
      readonly goal: number;
      readonly finished: boolean;
      readonly ratePerMinute: number;
      readonly requiredRatePerMinute: number;
      readonly qualifiedTicks: number;
      readonly graceTicks: number;
      readonly graceLimitTicks: number;
    };

export interface ProgressionSnapshot {
  readonly currentObjectiveId: ObjectiveId;
  readonly completedObjectiveIds: readonly ObjectiveId[];
  readonly unlockedContentIds: readonly string[];
  readonly tutorialStepId: TutorialStepId;
  readonly currentObjective: ObjectiveProgressSnapshot;
}

export type BuildingCounts = Readonly<
  Partial<Record<BuildingDefinitionId, number>>
>;

export interface SimulationSummarySnapshot {
  readonly seed: number;
  readonly tick: number;
  readonly delivered: number;
  readonly deliveredByItem: DeliveredByItem;
  readonly deliveryRatePerMinute: number;
  readonly deliveryRatePerMinuteByItem: DeliveredByItem;
  readonly progression: ProgressionSnapshot;
  readonly buildingCounts: BuildingCounts;
}

export interface SimulationSnapshot
  extends SimulationSummarySnapshot {
  readonly buildings: readonly BuildingSnapshot[];
}

export interface SimulationWorldSnapshot {
  readonly seed: number;
  readonly tick: number;
  readonly delivered: number;
  readonly topologyVersion: number;
  readonly tutorialStepId: TutorialStepId;
  readonly exploration: WorldExplorationSnapshot;
  readonly resourceNodes: readonly ResourceNodeSnapshot[];
  readonly buildings: readonly BuildingSnapshot[];
}

export interface WorldExplorationRevealArea {
  readonly sourceBuildingId: BuildingDefinitionId;
  readonly anchor: GridPosition;
  readonly bounds: GridBounds;
}

export interface WorldExplorationSnapshot {
  readonly worldBounds: GridBounds | null;
  readonly revealAreas: readonly WorldExplorationRevealArea[];
  /** Stable topology-derived key; unchanged simulation ticks reuse the grid. */
  readonly revision: string;
  /** O(1) authoritative cell visibility for bounded worlds. */
  readonly grid: WorldExplorationGrid | null;
}

export interface WorldExplorationGrid {
  readonly bounds: GridBounds;
  readonly width: number;
  readonly height: number;
  /** Row-major visibility bytes, indexed from bounds.minX/minY. */
  readonly revealedCells: Uint8Array;
}

export type SimObjectiveDefinition =
  | {
      readonly id: ObjectiveId;
      readonly kind: "delivery.total";
      readonly itemId: ItemId;
      readonly amount: number;
    }
  | {
      readonly id: ObjectiveId;
      readonly kind: "delivery.sustained-rate";
      readonly itemId: ItemId;
      readonly perMinute: number;
      readonly durationTicks: number;
      readonly graceTicks: number;
    };

export interface SimRecipeDefinition {
  readonly id: RecipeId;
  readonly processorBuildingIds: readonly BuildingDefinitionId[];
  readonly inputItemId: ItemId;
  readonly outputItemId: ItemId;
  readonly input?: readonly SimItemStackDefinition[];
  readonly output?: readonly SimItemStackDefinition[];
  readonly durationTicks: number;
}

export interface SimItemStackDefinition {
  readonly itemId: ItemId;
  readonly amount: number;
}

export interface SimUnlockDefinition {
  readonly id: UnlockId;
  readonly afterObjectiveId: ObjectiveId;
  readonly grantedContentIds: readonly string[];
}

export type TutorialCompletionDefinition =
  | {
      readonly kind: "tutorial.fact";
      readonly fact: TutorialAction;
    }
  | {
      readonly kind: "building.count";
      readonly buildingId: BuildingDefinitionId;
      readonly amount: number;
    }
  | {
      readonly kind: "delivery.total";
      readonly itemId: ItemId;
      readonly amount: number;
    }
  | {
      readonly kind: "content.unlocked";
      readonly contentId: string;
    }
  | {
      readonly kind: "objective.completed";
      readonly objectiveId: ObjectiveId;
    }
  | {
      readonly kind: "technology.completed";
      readonly technologyId: `technology.${string}`;
    }
  | {
      readonly kind: "none";
    };

export interface SimTutorialStepDefinition {
  readonly id: TutorialStepId;
  readonly completion: TutorialCompletionDefinition;
}

export interface SimulationContent {
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly itemIds: readonly ItemId[];
  readonly resourceNodes: readonly SimResourceNodeDefinition[];
  readonly resourceDistribution: ResourceDistributionDefinition;
  readonly buildings: readonly SimBuildingDefinition[];
  readonly beltProgressPerTick: number;
  readonly recipes: readonly SimRecipeDefinition[];
  readonly objectives: readonly SimObjectiveDefinition[];
  readonly unlocks: readonly SimUnlockDefinition[];
  readonly initiallyUnlockedContentIds: readonly string[];
  readonly tutorialSteps: readonly SimTutorialStepDefinition[];
}

export type TutorialAction =
  | {
      readonly type: "building.selected";
      readonly buildingId: BuildingDefinitionId;
    }
  | {
      readonly type: "building.rotated";
      readonly buildingId: BuildingDefinitionId;
    }
  | {
      readonly type: "belt.dragged";
      readonly buildingId: BuildingDefinitionId;
    }
  | {
      readonly type: "building.inspected";
      readonly buildingId: BuildingDefinitionId;
    }
  | {
      readonly type: "recipe.inspected";
      readonly recipeId: RecipeId;
    }
  | {
      readonly type: "panel.opened";
      readonly panelId: "build-catalog" | "assets" | "technology";
    };

export function tutorialActionKey(action: TutorialAction): string {
  if (action.type === "recipe.inspected") {
    return `${action.type}:${action.recipeId}`;
  }
  if (action.type === "panel.opened") {
    return `${action.type}:${action.panelId}`;
  }
  return `${action.type}:${action.buildingId}`;
}

export type DomainEvent =
  | {
      readonly type: "building.placed";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly direction: Direction;
    }
  | {
      readonly type: "building.removed";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
    }
  | {
      readonly type: "building.rotated";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly from: Direction;
      readonly to: Direction;
    }
  | {
      readonly type: "item.extracted";
      readonly buildingId: BuildingDefinitionId;
      readonly itemId: ItemId;
      readonly position: GridPosition;
    }
  | {
      readonly type: "recipe.started" | "recipe.completed";
      readonly buildingId: BuildingDefinitionId;
      readonly recipeId: RecipeId;
      readonly position: GridPosition;
    }
  | {
      readonly type: "recipe.selected";
      readonly buildingId: BuildingDefinitionId;
      readonly recipeId: RecipeId;
      readonly position: GridPosition;
    }
  | {
      readonly type: "item.delivered";
      readonly itemId: ItemId;
    }
  | {
      readonly type: "building.input-rejected";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
      readonly itemId: ItemId;
      readonly reason:
        | "wrong-input-side"
        | "unsupported-item";
    }
  | {
      readonly type:
        | "building.output-blocked"
        | "building.output-unblocked";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
    }
  | {
      readonly type: "objective.completed";
      readonly objectiveId: ObjectiveId;
    }
  | {
      readonly type:
        | "objective.rate-qualified"
        | "objective.rate-grace-started"
        | "objective.rate-recovered"
        | "objective.rate-reset";
      readonly objectiveId: ObjectiveId;
    }
  | {
      readonly type: "content.unlocked";
      readonly unlockId: UnlockId;
      readonly grantedContentIds: readonly string[];
    };

const DOMAIN_EVENT_FIELDS = new Map<string, readonly string[]>([
  ["building.placed", ["type", "buildingId", "position", "direction"]],
  ["building.removed", ["type", "buildingId", "position"]],
  ["building.rotated", ["type", "buildingId", "position", "from", "to"]],
  ["item.extracted", ["type", "buildingId", "itemId", "position"]],
  ["recipe.started", ["type", "buildingId", "recipeId", "position"]],
  ["recipe.completed", ["type", "buildingId", "recipeId", "position"]],
  ["recipe.selected", ["type", "buildingId", "recipeId", "position"]],
  ["item.delivered", ["type", "itemId"]],
  ["building.input-rejected", ["type", "buildingId", "position", "itemId", "reason"]],
  ["building.output-blocked", ["type", "buildingId", "position"]],
  ["building.output-unblocked", ["type", "buildingId", "position"]],
  ["objective.completed", ["type", "objectiveId"]],
  ["objective.rate-qualified", ["type", "objectiveId"]],
  ["objective.rate-grace-started", ["type", "objectiveId"]],
  ["objective.rate-recovered", ["type", "objectiveId"]],
  ["objective.rate-reset", ["type", "objectiveId"]],
  ["content.unlocked", ["type", "unlockId", "grantedContentIds"]]
]);

/** Validates the complete domain-event shape before tick publication. */
export function isValidDomainEvent(value: unknown): value is DomainEvent {
  const record = asRecord(value);
  const type = typeof record?.type === "string" ? record.type : undefined;
  const expected = type ? DOMAIN_EVENT_FIELDS.get(type) : undefined;
  if (!record || !expected || !hasExactKeys(record, expected)) return false;
  for (const [key, field] of Object.entries(record)) {
    if (key === "type") continue;
    if (key === "position") {
      if (!isValidPosition(field)) return false;
    } else if (["direction", "from", "to"].includes(key)) {
      if (!isDirection(field)) return false;
    } else if (key === "grantedContentIds") {
      if (!Array.isArray(field) || field.some((id) => !isNonEmptyString(id))) return false;
    } else if (!isNonEmptyString(field)) {
      return false;
    }
  }
  return type !== "building.input-rejected" ||
    record.reason === "wrong-input-side" || record.reason === "unsupported-item";
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function isValidPosition(value: unknown): value is GridPosition {
  const position = asRecord(value);
  return Boolean(position && hasExactKeys(position, ["x", "y"]) &&
    Number.isSafeInteger(position.x) && Number.isSafeInteger(position.y));
}

function isDirection(value: unknown): boolean {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 3;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export interface DomainEventEnvelope {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly event: DomainEvent;
}

export const DIRECTION_VECTORS: Readonly<Record<Direction, GridPosition>> = {
  0: { x: 0, y: -1 },
  1: { x: 1, y: 0 },
  2: { x: 0, y: 1 },
  3: { x: -1, y: 0 }
};

export function rotateClockwise(direction: Direction): Direction {
  return ((direction + 1) % 4) as Direction;
}

export function directionFromDelta(dx: number, dy: number): Direction | null {
  if (dx === 0 && dy === -1) return 0;
  if (dx === 1 && dy === 0) return 1;
  if (dx === 0 && dy === 1) return 2;
  if (dx === -1 && dy === 0) return 3;
  return null;
}
