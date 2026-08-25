import type {
  EraId,
  GridBounds,
  GridPosition,
  ItemId
} from "./civilization-types";

export type {
  EraId,
  GridBounds,
  GridPosition,
  ItemId
} from "./civilization-types";

export type CivilizationTechnologyId = `technology.${string}`;
export type CivilizationBuildingId = `building.${string}`;
export type HeadquartersId = `headquarters.${string}`;
export type HeadquartersLevelId = `headquarters-level.${string}`;
export type SettlementId = `settlement.${string}`;
export type SettlementStageId = `settlement-stage.${string}`;
export type SupplyTargetId = `supply-target.${string}`;
export type ConstructionProjectId = `construction-project.${string}`;
export type CapabilityId = `capability.${string}`;
export type CivilizationObjectiveId = `objective.${string}`;

export type ConstructionProjectStatus =
  | "authorized"
  | "waiting-materials"
  | "constructing"
  | "paused"
  | "completed";

export type SupplyPhase = "unavailable" | "construction" | "sustained";

export type SupplyStatus =
  | "idle"
  | "qualifying"
  | "qualified"
  | "grace"
  | "paused"
  | "restored";

export type SupplyInterruptionReason =
  | "below-target-rate"
  | "grace-expired"
  | "none";

export interface CivilizationItemStack {
  readonly itemId: ItemId;
  readonly amount: number;
}

export interface CivilizationConstructionState {
  readonly projectId: ConstructionProjectId;
  readonly targetId: SupplyTargetId;
  readonly status: ConstructionProjectStatus;
  readonly cost: readonly CivilizationItemStack[];
  readonly contributedItems: readonly CivilizationItemStack[];
  readonly progressTicks: number;
  readonly completionTicks: number;
}

export interface HeadquartersState {
  readonly id: HeadquartersId;
  readonly buildingId: CivilizationBuildingId;
  readonly position: GridPosition;
  readonly levelId: HeadquartersLevelId;
  readonly project: CivilizationConstructionState | null;
}

export interface SettlementState {
  readonly id: SettlementId;
  readonly definitionId: SettlementId;
  readonly position: GridPosition;
  readonly established: boolean;
  readonly stageId: SettlementStageId;
  readonly project: CivilizationConstructionState | null;
}

export interface SupplyDeliveryRecord {
  readonly tick: number;
  readonly itemId: ItemId;
  readonly amount: number;
}

export interface SupplyTargetState {
  readonly targetId: SupplyTargetId;
  readonly itemId: ItemId;
  readonly phase: SupplyPhase;
  readonly targetRatePerMinute: number;
  readonly measurementWindowTicks: number;
  readonly qualificationTicksRequired: number;
  readonly graceTicksAllowed: number;
  readonly status: SupplyStatus;
  readonly qualifiedTicks: number;
  readonly graceTicks: number;
  readonly interruptionReason: SupplyInterruptionReason;
  /** Only sustained deliveries live here; construction is ledgered on its project. */
  readonly deliveries: readonly SupplyDeliveryRecord[];
}

export interface CivilizationState {
  readonly seed: number;
  readonly tick: number;
  readonly nextEventId: number;
  readonly worldBounds: GridBounds;
  readonly activeEraId: EraId;
  readonly readyEraId: EraId | null;
  readonly completedTechnologyIds: readonly CivilizationTechnologyId[];
  readonly grantedCapabilityIds: readonly CapabilityId[];
  readonly activeObjectiveIds: readonly CivilizationObjectiveId[];
  readonly headquarters: HeadquartersState;
  readonly settlement: SettlementState;
  readonly supplyTargets: readonly SupplyTargetState[];
}

/** Internal command schema. The facade does not expose a generic dispatcher. */
export type CivilizationCommand =
  | {
      readonly type: "construction.authorize";
      readonly projectId: ConstructionProjectId;
      readonly targetId: SupplyTargetId;
    }
  | {
      readonly type: "era.transition-authorize";
      readonly fromEraId: EraId;
      readonly toEraId: EraId;
    };

export type CivilizationCommandFailureReason =
  | "invalid-command"
  | "unknown-project"
  | "unknown-target"
  | "project-already-active"
  | "technology-required"
  | "site-not-established"
  | "wrong-project-target"
  | "unsupported-delivery-item"
  | "invalid-delivery-amount"
  | "target-not-available"
  | "wrong-era"
  | "era-already-active"
  | "era-requirements-not-met"
  | "target-outside-scenario";

export type CivilizationEvent =
  | {
      readonly type: "technology.completed";
      readonly technologyId: CivilizationTechnologyId;
    }
  | {
      readonly type: "construction.started";
      readonly projectId: ConstructionProjectId;
      readonly targetId: SupplyTargetId;
    }
  | {
      readonly type: "construction.paused";
      readonly projectId: ConstructionProjectId;
      readonly targetId: SupplyTargetId;
      readonly reason: "waiting-materials";
    }
  | {
      readonly type: "construction.resumed";
      readonly projectId: ConstructionProjectId;
      readonly targetId: SupplyTargetId;
    }
  | {
      readonly type: "construction.stage-completed";
      readonly projectId: ConstructionProjectId;
      readonly targetId: SupplyTargetId;
    }
  | {
      readonly type: "headquarters.level-completed";
      readonly headquartersId: HeadquartersId;
      readonly levelId: HeadquartersLevelId;
    }
  | {
      readonly type: "item.delivered";
      readonly targetId: SupplyTargetId;
      readonly itemId: ItemId;
      readonly amount: number;
    }
  | {
      readonly type: "settlement.supply-qualified";
      readonly targetId: SupplyTargetId;
      readonly itemId: ItemId;
      readonly currentRatePerMinute: number;
      readonly targetRatePerMinute: number;
    }
  | {
      readonly type: "settlement.supply-lost";
      readonly targetId: SupplyTargetId;
      readonly itemId: ItemId;
      readonly reason: "below-target-rate" | "grace-expired";
    }
  | {
      readonly type: "settlement.stage-completed";
      readonly settlementId: SettlementId;
      readonly stageId: SettlementStageId;
    }
  | {
      readonly type: "era.qualified";
      readonly eraId: EraId;
    }
  | {
      readonly type: "era.transition-authorized";
      readonly fromEraId: EraId;
      readonly toEraId: EraId;
    }
  | {
      readonly type: "era.activated";
      readonly eraId: EraId;
    }
  | {
      readonly type: "content.unlocked";
      readonly grantedContentIds: readonly string[];
    };

export interface CivilizationEventEnvelope {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly event: CivilizationEvent;
}

export interface CivilizationSupplySnapshot {
  readonly targetId: SupplyTargetId;
  readonly itemId: ItemId;
  readonly phase: SupplyPhase;
  readonly status: SupplyStatus;
  readonly currentRatePerMinute: number;
  readonly targetRatePerMinute: number;
  readonly measurementWindowTicks: number;
  readonly qualificationTicks: number;
  readonly qualificationTicksRequired: number;
  readonly graceTicks: number;
  readonly graceTicksAllowed: number;
  readonly interruptionReason: SupplyInterruptionReason;
  readonly deliveryCountInWindow: number;
  readonly lastDeliveryTick: number | null;
}

export interface CivilizationRequirementsSnapshot {
  readonly technologyCompleted: boolean;
  readonly completedTechnologyCount?: number;
  readonly requiredTechnologyCount?: number;
  readonly headquartersAwakened: boolean;
  readonly settlementOutpost: boolean;
  readonly supplyQualified: boolean;
  readonly ready: boolean;
}

export interface CivilizationSnapshot {
  readonly tick: number;
  readonly seed: number;
  readonly nextEventId: number;
  readonly worldBounds: GridBounds;
  readonly activeEraId: EraId;
  readonly readyEraId: EraId | null;
  readonly headquarters: HeadquartersState;
  readonly settlement: SettlementState;
  readonly supplyTargets: readonly CivilizationSupplySnapshot[];
  readonly requirements: CivilizationRequirementsSnapshot;
  readonly completedTechnologyIds: readonly CivilizationTechnologyId[];
  readonly grantedCapabilityIds: readonly CapabilityId[];
  readonly activeObjectiveIds: readonly CivilizationObjectiveId[];
}

export interface CivilizationCommandSuccess {
  readonly ok: true;
  readonly events: readonly CivilizationEventEnvelope[];
  readonly snapshot: CivilizationSnapshot;
}

export interface CivilizationCommandFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
  readonly events: readonly [];
  readonly snapshot: CivilizationSnapshot;
}

export type CivilizationCommandResult =
  | CivilizationCommandSuccess
  | CivilizationCommandFailure;

export interface TargetedDeliveryResult {
  readonly ok: true;
  readonly events: readonly CivilizationEventEnvelope[];
  readonly snapshot: CivilizationSnapshot;
}

export interface TargetedDeliveryFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
  readonly events: readonly [];
  readonly snapshot: CivilizationSnapshot;
}

export type TargetedDeliveryResultOrFailure =
  | TargetedDeliveryResult
  | TargetedDeliveryFailure;
