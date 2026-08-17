import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { CivilizationState } from "../domain/civilization-model";
import type { SimulationContent } from "../domain/simulation-model";
import { validateCivilizationDefinition } from "../systems/civilization-definition-validation";
import { hasAllEraRequirements } from "../systems/civilization-era";
import { validateCivilizationState, type ValidatedCivilizationState } from "../systems/civilization-state-validation";
import { isRecord } from "./save-value-validation";
import type { SaveGameV8 } from "./save-v8-schema";
import { validateV8Base, validateV8Counters, validateV8EraReferences, validateV8Header } from "./save-v8-header-validation";
import { validateV8Headquarters, validateV8Settlement, validateV8SupplyTargets } from "./save-v8-civilization-validation";

export class InvalidSaveGameV8Error extends Error {
  constructor(
    message: string,
    readonly rawBytes: string | null = null
  ) {
    super(message);
    this.name = "InvalidSaveGameV8Error";
  }
}

export class ProtectedV7SaveError extends Error {
  constructor(readonly rawBytes: string) {
    super("SaveGame V7 is protected and cannot enter the V8 load/write path");
    this.name = "ProtectedV7SaveError";
  }
}

export class UnsupportedNewerSaveGameV8Error extends Error {
  constructor(readonly schemaVersion: number) {
    super(`SaveGame schema ${schemaVersion} is newer than supported V8`);
    this.name = "UnsupportedNewerSaveGameV8Error";
  }
}

export function validateSaveGameV8(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): SaveGameV8 {
  const validated = validateSaveGameV8State(value, definition, content);
  return validated.save;
}

export interface ValidatedSaveGameV8 {
  readonly save: SaveGameV8;
  readonly civilizationState: ValidatedCivilizationState;
}

export function validateSaveGameV8State(
  value: unknown,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): ValidatedSaveGameV8 {
  try {
    validateCivilizationDefinition(definition);
    if (!content || typeof content !== "object") throw new Error("Simulation content is required for V8 validation");
    if (!isRecord(value)) throw new Error("SaveGame V8 must be an object");
    if (value.schemaVersion === 7) throw new Error("V7 validation requires the raw-string decode boundary");
    if (value.schemaVersion !== 8) {
      if (typeof value.schemaVersion === "number" && Number.isSafeInteger(value.schemaVersion) && value.schemaVersion > 8) throw new UnsupportedNewerSaveGameV8Error(value.schemaVersion);
      throw new Error("Unsupported SaveGame V8 schema");
    }
    validateV8Header(value, definition, content);
    const counters = validateV8Counters(value);
    const base = validateV8Base(value, content, counters.seed, counters.tick, definition);
    const references = validateV8EraReferences(value, definition);
    const headquarters = validateV8Headquarters(value.headquarters, counters.tick, definition);
    const settlement = validateV8Settlement(value.settlement, counters.tick, definition);
    const supplyTargets = validateV8SupplyTargets(value.supplyTargets, counters.tick, definition);
    const state: CivilizationState = {
      seed: counters.seed,
      tick: counters.tick,
      nextEventId: counters.nextEventId,
      worldBounds: { ...definition.worldBounds },
      activeEraId: references.activeEraId,
      readyEraId: references.readyEraId,
      completedTechnologyIds: references.completedTechnologyIds,
      grantedCapabilityIds: references.grantedCapabilityIds,
      activeObjectiveIds: references.activeObjectiveIds,
      headquarters,
      settlement,
      supplyTargets
    };
    validateCivilizationState(state, definition);
    if (base.tick !== state.tick) throw new Error("V8 base and civilization ticks differ");
    if (state.activeEraId === definition.transition.fromEraId && state.readyEraId === definition.transition.toEraId && !hasAllEraRequirements(state, definition)) throw new Error("SaveGame V8 ready era does not match its four facts");
    const save: SaveGameV8 = {
      ...base,
      schemaVersion: 8,
      contentVersion: definition.contentVersion,
      rulesetVersion: definition.rulesetVersion,
      worldGenerationVersion: definition.worldGenerationVersion,
      scenarioId: definition.scenarioId,
      scenarioVersion: definition.scenarioVersion,
      worldBounds: { ...definition.worldBounds },
      nextEventId: counters.nextEventId,
      activeEraId: state.activeEraId,
      readyEraId: state.readyEraId,
      completedTechnologyIds: [...state.completedTechnologyIds],
      grantedCapabilityIds: [...state.grantedCapabilityIds],
      activeObjectiveIds: [...state.activeObjectiveIds],
      headquarters: state.headquarters,
      settlement: state.settlement,
      supplyTargets: state.supplyTargets
    };
    return { save, civilizationState: validateCivilizationState(state, definition) };
  } catch (error) {
    if (error instanceof UnsupportedNewerSaveGameV8Error || error instanceof InvalidSaveGameV8Error) throw error;
    throw new InvalidSaveGameV8Error(error instanceof Error ? error.message : "Invalid SaveGame V8");
  }
}
