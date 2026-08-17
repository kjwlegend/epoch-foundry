import type { BuildingState, DeliveredByItem, DeliveryRecord } from "../domain/simulation-model";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationConstructionState,
  CivilizationState,
  HeadquartersState,
  SettlementState,
  SupplyTargetState
} from "../domain/civilization-model";
import type { SavedBuildingRuntimeState, SavedProgressionState, SaveGameV7 } from "./save-schema";
import { normalizeSupplyTarget } from "../systems/civilization-supply";
import { validateCivilizationDefinition } from "../systems/civilization-definition-validation";
import { isValidatedCivilizationState, validateCivilizationState, type ValidatedCivilizationState } from "../systems/civilization-state-validation";
import type { SimulationContent } from "../domain/simulation-model";
import { validateSaveGameV8 } from "./save-v8-validation";

export const CURRENT_MVP_SAVE_SCHEMA_VERSION = 8 as const;

export type SaveGameV8 = Omit<
  SaveGameV7,
  "schemaVersion" | "contentVersion" | "rulesetVersion"
> & {
  readonly schemaVersion: typeof CURRENT_MVP_SAVE_SCHEMA_VERSION;
  readonly contentVersion: string;
  readonly rulesetVersion: string;
  readonly worldGenerationVersion: number;
  readonly scenarioId: string;
  readonly scenarioVersion: number;
  readonly worldBounds: CivilizationState["worldBounds"];
  readonly nextEventId: number;
  readonly activeEraId: CivilizationState["activeEraId"];
  readonly readyEraId: CivilizationState["readyEraId"];
  readonly completedTechnologyIds: CivilizationState["completedTechnologyIds"];
  readonly grantedCapabilityIds: CivilizationState["grantedCapabilityIds"];
  readonly activeObjectiveIds: CivilizationState["activeObjectiveIds"];
  readonly headquarters: HeadquartersState;
  readonly settlement: SettlementState;
  readonly supplyTargets: readonly SupplyTargetState[];
};

export interface CivilizationSaveProjection {
  readonly state: ValidatedCivilizationState;
  readonly base: SaveGameV7;
}

export function createSaveGameV8(
  projection: CivilizationSaveProjection,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): SaveGameV8 {
  validateCivilizationDefinition(definition);
  const state = projection.state;
  if (!isValidatedCivilizationState(state, definition)) throw new Error("SaveGame V8 creation requires definition-bound validator output");
  const validatedState = validateCivilizationState(state, definition);
  const base = projection.base;
  if (base.tick !== validatedState.tick || base.seed !== validatedState.seed) throw new Error("V8 base and civilization identity differs");
  const candidate: SaveGameV8 = {
    schemaVersion: CURRENT_MVP_SAVE_SCHEMA_VERSION,
    contentVersion: definition.contentVersion,
    rulesetVersion: definition.rulesetVersion,
    worldGenerationVersion: definition.worldGenerationVersion,
    scenarioId: definition.scenarioId,
    scenarioVersion: definition.scenarioVersion,
    worldBounds: { ...validatedState.worldBounds },
    nextEventId: validatedState.nextEventId,
    activeEraId: validatedState.activeEraId,
    readyEraId: validatedState.readyEraId,
    completedTechnologyIds: [...validatedState.completedTechnologyIds].sort(),
    grantedCapabilityIds: [...validatedState.grantedCapabilityIds].sort(),
    activeObjectiveIds: [...validatedState.activeObjectiveIds].sort(),
    headquarters: cloneHeadquarters(validatedState.headquarters),
    settlement: cloneSettlement(validatedState.settlement),
    supplyTargets: validatedState.supplyTargets
      .map((target) => normalizeSupplyTarget(target, validatedState.tick))
      .sort((first, second) => first.targetId.localeCompare(second.targetId)),
    seed: base.seed,
    tick: base.tick,
    fractionalTicks: base.fractionalTicks,
    delivered: base.delivered,
    deliveredByItem: cloneDeliveredByItem(base.deliveredByItem),
    nextItemId: base.nextItemId,
    buildings: base.buildings.map(cloneSavedBuilding),
    deliveryRecords: base.deliveryRecords.map((record) => ({ ...record })),
    buildingRuntime: base.buildingRuntime.map((runtime) => ({
      ...runtime,
      position: { ...runtime.position },
      outputTicks: [...runtime.outputTicks]
    })),
    progression: {
      ...base.progression,
      completedObjectiveIds: [...base.progression.completedObjectiveIds],
      unlockedContentIds: [...base.progression.unlockedContentIds],
      tutorialFacts: base.progression.tutorialFacts.map((fact) => ({ ...fact })),
      sustainedObjectives: base.progression.sustainedObjectives.map((objective) => ({ ...objective }))
    }
  };
  return validateSaveGameV8(candidate, definition, content);
}

function cloneHeadquarters(state: HeadquartersState): HeadquartersState {
  return {
    ...state,
    position: { ...state.position },
    project: state.project ? cloneProject(state.project) : null
  };
}

function cloneSettlement(state: SettlementState): SettlementState {
  return {
    ...state,
    position: { ...state.position },
    project: state.project ? cloneProject(state.project) : null
  };
}

function cloneProject(project: CivilizationConstructionState): CivilizationConstructionState {
  return {
    ...project,
    cost: project.cost.map((stack) => ({ ...stack })),
    contributedItems: project.contributedItems.map((stack) => ({ ...stack }))
  };
}

function cloneDeliveredByItem(value: DeliveredByItem): DeliveredByItem {
  return Object.fromEntries(
    Object.entries(value).sort(([first], [second]) => first.localeCompare(second))
  );
}

function cloneSavedBuilding(building: BuildingState): BuildingState {
  if (building.kind === "passive") {
    return {
      buildingId: building.buildingId,
      kind: "passive",
      position: { ...building.position },
      direction: building.direction,
      item: null
    };
  }
  if (building.kind === "extractor") {
    return {
      ...building,
      position: { ...building.position },
      sourceStates: building.sourceStates.map((source) => ({
        ...source,
        position: { ...source.position }
      })),
      outputQueue: building.outputQueue.map((item) => ({ ...item }))
    };
  }
  if (building.kind === "splitter-four-phase") {
    return {
      ...building,
      position: { ...building.position },
      inputLeftItem: building.inputLeftItem
        ? { ...building.inputLeftItem }
        : null,
      inputRightItem: building.inputRightItem
        ? { ...building.inputRightItem }
        : null
    };
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return {
      ...building,
      position: { ...building.position },
      item: null,
      inputBuffer: building.inputBuffer.map((item) => ({ ...item })),
      activeInputItems: building.activeInputItems.map((item) => ({ ...item })),
      outputQueue: building.outputQueue.map((item) => ({ ...item }))
    };
  }
  return {
    ...building,
    position: { ...building.position },
    item: building.item ? { ...building.item } : null
  };
}
