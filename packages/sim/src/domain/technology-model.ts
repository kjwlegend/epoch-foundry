export type TechnologyId = `technology.${string}`;
export type TechnologyEraId = `era.${string}`;
export type TechnologyItemId = `item.${string}`;

export type TechnologyBranchId =
  | "gathering"
  | "construction"
  | "materials"
  | "logistics"
  | "research"
  | "combat";

export type TechnologyAuthorityTier =
  | "CURRENT-EXECUTABLE"
  | "ROADMAP-VISIBLE"
  | "HOLD";

export interface TechnologyItemStack {
  readonly itemId: TechnologyItemId;
  readonly amount: number;
}

export interface TechnologyGrantSet {
  readonly buildingIds: readonly string[];
  readonly recipeIds: readonly string[];
  readonly itemIds: readonly string[];
  readonly capabilityIds: readonly string[];
  readonly projectIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly settlementIds: readonly string[];
}

export interface TechnologyResearchDefinition {
  readonly id: TechnologyId;
  readonly deterministicOrder: number;
  readonly eraId: TechnologyEraId;
  readonly branchId: TechnologyBranchId;
  readonly tier: number;
  readonly prerequisiteIds: readonly TechnologyId[];
  readonly materialCosts: readonly TechnologyItemStack[];
  /** Exact deterministic work at 20 UPS; null for non-executable roadmap/HOLD nodes. */
  readonly durationTicks: number | null;
  readonly grants: TechnologyGrantSet;
  readonly authorityTier: TechnologyAuthorityTier;
  readonly runtimePublicationAllowed: boolean;
}

export interface TechnologyResearchCatalog {
  readonly version: string;
  readonly initialSelectedTechnologyId: TechnologyId;
  readonly definitions: readonly TechnologyResearchDefinition[];
}

export type TechnologyRateEffectKind =
  | "extraction-speed"
  | "belt-speed";

/**
 * Declarative technology effect owned by Content. Simulation derives the
 * effective rate from completed technologies and never persists a duplicate
 * multiplier.
 */
export interface TechnologyRateEffectDefinition {
  readonly technologyId: TechnologyId;
  readonly kind: TechnologyRateEffectKind;
  readonly multiplierPermille: number;
}

export interface TechnologyRateModifiers {
  readonly extractionSpeedMultiplierPermille: number;
  readonly beltSpeedMultiplierPermille: number;
}

/** Declarative Content injection; Simulation remains the controller owner. */
export interface SimulationTechnologyOptions {
  readonly catalog: TechnologyResearchCatalog;
  readonly rateEffects?: readonly TechnologyRateEffectDefinition[];
  readonly initialSelectedTechnologyIdByEra?: Readonly<
    Partial<Record<TechnologyEraId, TechnologyId>>
  >;
}

export interface TechnologyContributionState {
  readonly technologyId: TechnologyId;
  readonly items: readonly TechnologyItemStack[];
}

export interface TechnologyResearchState {
  readonly selectedTechnologyId: TechnologyId | null;
  readonly contributions: readonly TechnologyContributionState[];
  readonly completedTechnologyIds: readonly TechnologyId[];
  readonly acceptedDeliveryIds: readonly string[];
  readonly nextEventId: number;
}

export type TechnologyResearchRunState =
  | "selected"
  | "researching"
  | "paused";

export interface TechnologyResearchRun {
  readonly technologyId: TechnologyId;
  readonly reservationId: string | null;
  readonly durationTicksAtStart: number;
  readonly elapsedTicks: number;
  readonly runState: TechnologyResearchRunState;
}

export interface TechnologyResearchTimingState {
  readonly catalogVersion: string;
  readonly activeTechnologyId: TechnologyId | null;
  readonly queueTechnologyIds: readonly TechnologyId[];
  readonly runs: readonly TechnologyResearchRun[];
}

export type TechnologyCommand =
  | {
      readonly type: "technology.select";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.pause";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.queue";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.cancel";
      readonly technologyId: TechnologyId;
    };

export interface TechnologyGateSnapshot {
  readonly activeEraId: TechnologyEraId;
}

export type TechnologyBlockedReason =
  | "roadmap-visible"
  | "hold"
  | "era-required"
  | "prerequisite-required";

export type TechnologyNodeStatus =
  | "available"
  | "active"
  | "completed"
  | "blocked";

export type TechnologyResearchNodeState =
  | "available"
  | "queued"
  | "selected"
  | "researching"
  | "paused"
  | "completed"
  | "blocked";

export type TechnologyPauseReason =
  | "awaiting-materials"
  | "player-paused"
  | "player-switched"
  | "simulation-paused"
  | "stockpile-unavailable"
  | "reservation-invalid"
  | "era-required"
  | "prerequisite-required"
  | "roadmap-visible"
  | "hold"
  | "technology-definition-mismatch"
  | "save-validation-required"
  | "queue-node-invalid";

export interface TechnologyNodeSnapshot {
  readonly technologyId: TechnologyId;
  readonly status: TechnologyNodeStatus;
  readonly blockedReason: TechnologyBlockedReason | null;
  readonly contributions: readonly TechnologyItemStack[];
  readonly remainingCosts: readonly TechnologyItemStack[];
  readonly durationTicks: number | null;
  readonly elapsedTicks: number;
  readonly remainingTicks: number | null;
  readonly progressPermille: number | null;
  readonly researchState: TechnologyResearchNodeState;
  readonly pauseReason: TechnologyPauseReason | null;
  readonly reservationId: string | null;
  readonly requiredCosts: readonly TechnologyItemStack[];
  readonly legacyConsumedCosts: readonly TechnologyItemStack[];
  readonly reservedCosts: readonly TechnologyItemStack[];
  readonly missingCosts: readonly TechnologyItemStack[];
}

export interface TechnologyResearchSnapshot {
  readonly catalogVersion: string;
  readonly activeTechnologyId: TechnologyId | null;
  readonly queueTechnologyIds: readonly TechnologyId[];
  readonly completedTechnologyIds: readonly TechnologyId[];
  readonly nodes: readonly TechnologyNodeSnapshot[];
}

export type TechnologyCommandFailureReason =
  | "invalid-command"
  | "invalid-tick"
  | "unknown-technology"
  | "technology-not-executable"
  | "technology-completed"
  | "technology-already-queued"
  | "technology-not-scheduled"
  | "queue-node-invalid"
  | "reservation-invalid"
  | "technology-definition-mismatch"
  | "era-required"
  | "prerequisite-required"
  | "research-target-not-selected"
  | "wrong-research-target"
  | "unsupported-item"
  | "invalid-amount"
  | "excess-amount"
  | "invalid-delivery-id"
  | "duplicate-delivery";

export type TechnologyEvent =
  | {
      readonly type: "technology.selection-changed";
      readonly previousTechnologyId: TechnologyId | null;
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.queued";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.started";
      readonly technologyId: TechnologyId;
      readonly durationTicks: number;
    }
  | {
      readonly type: "technology.paused";
      readonly technologyId: TechnologyId;
      readonly reason: "player-paused" | "player-switched";
    }
  | {
      readonly type: "technology.cancelled";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "technology.contribution-accepted";
      readonly deliveryId: string;
      readonly technologyId: TechnologyId;
      readonly itemId: TechnologyItemId;
      readonly amount: number;
      readonly contributedAmount: number;
      readonly requiredAmount: number;
    }
  | {
      readonly type: "technology.completed";
      readonly technologyId: TechnologyId;
    }
  | {
      readonly type: "content.unlocked";
      readonly technologyId: TechnologyId;
      readonly grants: TechnologyGrantSet;
    };

export interface TechnologyEventEnvelope {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInCommand: number;
  readonly event: TechnologyEvent;
}

export interface TechnologyCommandSuccess {
  readonly ok: true;
  readonly events: readonly TechnologyEventEnvelope[];
  readonly snapshot: TechnologyResearchSnapshot;
}

export interface TechnologyCommandFailure {
  readonly ok: false;
  readonly reason: TechnologyCommandFailureReason;
  readonly events: readonly [];
  readonly snapshot: TechnologyResearchSnapshot;
}

export type TechnologyCommandResult =
  | TechnologyCommandSuccess
  | TechnologyCommandFailure;
