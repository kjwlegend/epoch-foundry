import type {
  CapabilityId,
  CivilizationBuildingId,
  CivilizationConstructionState,
  CivilizationItemStack,
  CivilizationObjectiveId,
  CivilizationTechnologyId,
  HeadquartersId,
  HeadquartersLevelId,
  SettlementId,
  SettlementStageId,
  SupplyTargetId
} from "./civilization-model";
import type {
  EraId,
  GridBounds,
  GridPosition,
  ItemId
} from "./civilization-types";

export interface CivilizationProjectDefinition {
  readonly projectId: CivilizationConstructionState["projectId"];
  readonly targetId: SupplyTargetId;
  readonly cost: readonly CivilizationItemStack[];
  readonly completionTicks: number;
}

export interface CivilizationHeadquartersDefinition {
  readonly id: HeadquartersId;
  readonly buildingId: CivilizationBuildingId;
  readonly position: GridPosition;
  readonly footprint: readonly GridPosition[];
  readonly initialLevelId: HeadquartersLevelId;
  readonly awakenedLevelId: HeadquartersLevelId;
  readonly requiredTechnologyId: CivilizationTechnologyId;
  readonly project: CivilizationProjectDefinition;
}

export interface CivilizationSupplyDefinition {
  readonly targetId: SupplyTargetId;
  readonly itemId: ItemId;
  readonly targetRatePerMinute: number;
  readonly measurementWindowTicks: number;
  readonly qualificationTicks: number;
  readonly graceTicks: number;
}

export interface CivilizationSettlementDefinition {
  readonly id: SettlementId;
  readonly definitionId: SettlementId;
  readonly position: GridPosition;
  readonly footprint: readonly GridPosition[];
  readonly dormantStageId: SettlementStageId;
  readonly outpostStageId: SettlementStageId;
  readonly project: CivilizationProjectDefinition;
  readonly sustainedSupply: CivilizationSupplyDefinition;
}

export interface CivilizationEraTransitionDefinition {
  readonly fromEraId: EraId;
  readonly toEraId: EraId;
  readonly requiredTechnologyId: CivilizationTechnologyId;
  /**
   * When present, this is the complete authoritative technology set for the
   * player-confirmed transition. Older controlled fixtures omit it and retain
   * the original four-fact qualification contract.
   */
  readonly requiredTechnologyIds?: readonly CivilizationTechnologyId[];
  readonly requiredHeadquartersLevelId: HeadquartersLevelId;
  readonly requiredSettlementStageId: SettlementStageId;
  readonly sustainedSupplyTargetId: SupplyTargetId;
  readonly grantedCapabilityIds: readonly CapabilityId[];
  readonly grantedObjectiveIds: readonly CivilizationObjectiveId[];
}

export function civilizationTransitionTechnologyIds(
  definition: CivilizationDefinitionPort
): readonly CivilizationTechnologyId[] {
  return definition.transition.requiredTechnologyIds ?? Object.freeze([
    definition.transition.requiredTechnologyId
  ]);
}

export function usesTechnologyOnlyEraQualification(
  definition: CivilizationDefinitionPort
): boolean {
  return definition.transition.requiredTechnologyIds !== undefined;
}

/**
 * Ordered, definition-derived era facts for generic Sim consumers. Content
 * owns the concrete graph; persistence and state validation only project it.
 */
export function civilizationEraChain(
  definition: CivilizationDefinitionPort
): readonly EraId[] {
  return Object.freeze([
    definition.transition.fromEraId,
    definition.transition.toEraId,
    ...(definition.advancedTransitions ?? []).map(({ toEraId }) => toEraId)
  ]);
}

export type CivilizationAdvancedEraRequirement =
  | {
      readonly kind: "technology.completed";
      readonly technologyId: `technology.${string}`;
    }
  | {
      readonly kind: "building.placed";
      readonly buildingId: `building.${string}`;
      readonly minimumCount: number;
    }
  | {
      readonly kind: "headquarters.delivery-total";
      readonly itemId: `item.${string}`;
      readonly amount: number;
    }
  | {
      readonly kind: "headquarters.cumulative-delivered-at-least";
      readonly itemId: `item.${string}`;
      readonly amount: number;
    };

export interface CivilizationAdvancedEraTransitionDefinition {
  readonly transitionId: `era-transition.${string}`;
  readonly fromEraId: EraId;
  readonly toEraId: EraId;
  readonly automaticFacts: readonly CivilizationAdvancedEraRequirement[];
  readonly commitGrants: {
    readonly buildingIds: readonly string[];
    readonly revealedResourceNodeIds: readonly string[];
    readonly initialSelectedTechnologyId: `technology.${string}`;
    readonly capabilityIds: readonly string[];
  };
}

export interface CivilizationAdvancedEraRequirementSnapshot {
  readonly requirement: CivilizationAdvancedEraRequirement;
  readonly currentAmount: number;
  readonly satisfied: boolean;
}

export interface CivilizationAdvancedEraTransitionSnapshot {
  readonly transitionId: `era-transition.${string}`;
  readonly fromEraId: EraId;
  readonly toEraId: EraId;
  readonly activeEraId: EraId;
  readonly ready: boolean;
  readonly requirements: readonly CivilizationAdvancedEraRequirementSnapshot[];
  readonly commitGrants: CivilizationAdvancedEraTransitionDefinition["commitGrants"];
}

export interface CivilizationBlockedEraQualificationDefinition {
  readonly transitionId: `era-transition.${string}`;
  readonly fromEraId: EraId;
  readonly toEraId: EraId;
  readonly automaticFacts: readonly CivilizationAdvancedEraRequirement[];
  readonly authorizationAvailable: false;
}

export interface CivilizationBlockedEraQualificationSnapshot {
  readonly transitionId: `era-transition.${string}`;
  readonly fromEraId: EraId;
  readonly toEraId: EraId;
  readonly activeEraId: EraId;
  readonly ready: boolean;
  readonly authorizationAvailable: false;
  readonly requirements: readonly CivilizationAdvancedEraRequirementSnapshot[];
}

/**
 * The only product-specific input consumed by the civilization rules.
 * Content/Web owns the concrete values; Sim validates and evaluates them.
 */
export interface CivilizationDefinitionPort {
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly worldGenerationVersion: number;
  readonly scenarioId: string;
  readonly scenarioVersion: number;
  readonly worldBounds: GridBounds;
  readonly initialEraId: EraId;
  readonly transition: CivilizationEraTransitionDefinition;
  readonly advancedTransitions?: readonly CivilizationAdvancedEraTransitionDefinition[];
  readonly blockedEraQualifications?: readonly CivilizationBlockedEraQualificationDefinition[];
  readonly headquarters: CivilizationHeadquartersDefinition;
  readonly settlement: CivilizationSettlementDefinition;
}

export interface CivilizationScenarioInitialization {
  readonly scenarioId: string;
  readonly source: "controlled-fixture" | "research-authority";
  readonly completedTechnologyIds: readonly CivilizationTechnologyId[];
}
