import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { CivilizationState, EraId } from "../domain/civilization-model";
import type { SimulationContent } from "../domain/simulation-model";
import { validateSave } from "./save-validation";
import type { SavedProgressionState } from "./save-schema";
import { isRecord, requireArray, requireExactFields, requireNonNegativeInteger, requirePositiveInteger, requireUint32 } from "./save-value-validation";

export const V8_FIELDS = [
  "schemaVersion", "contentVersion", "rulesetVersion", "worldGenerationVersion",
  "scenarioId", "scenarioVersion", "worldBounds", "nextEventId", "activeEraId",
  "readyEraId", "completedTechnologyIds", "grantedCapabilityIds",
  "activeObjectiveIds", "headquarters", "settlement", "supplyTargets", "seed", "tick",
  "fractionalTicks", "delivered", "deliveredByItem", "nextItemId", "buildings",
  "deliveryRecords", "buildingRuntime", "progression"
] as const;

export function validateV8Header(
  value: Record<string, unknown>,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): void {
  requireExactFields(value, V8_FIELDS, "saveV8");
  if (!isRecord(value.worldBounds)) throw new Error("Invalid saveV8.worldBounds");
  requireExactFields(value.worldBounds, ["minX", "maxX", "minY", "maxY"], "saveV8.worldBounds");
  if (![value.worldBounds.minX, value.worldBounds.maxX, value.worldBounds.minY, value.worldBounds.maxY].every((coordinate) => typeof coordinate === "number" && Number.isSafeInteger(coordinate))) throw new Error("Invalid saveV8.worldBounds");
  if (value.worldBounds.minX !== definition.worldBounds.minX || value.worldBounds.maxX !== definition.worldBounds.maxX || value.worldBounds.minY !== definition.worldBounds.minY || value.worldBounds.maxY !== definition.worldBounds.maxY) throw new Error("SaveGame V8 world bounds do not match the definition");
  if (value.contentVersion !== definition.contentVersion || value.contentVersion !== content.contentVersion ||
      value.rulesetVersion !== definition.rulesetVersion || value.rulesetVersion !== content.rulesetVersion ||
      value.worldGenerationVersion !== definition.worldGenerationVersion || value.scenarioId !== definition.scenarioId ||
      value.scenarioVersion !== definition.scenarioVersion) {
    throw new Error("SaveGame V8 header does not match content and definition");
  }
}

export function validateV8Base(
  value: Record<string, unknown>,
  content: SimulationContent,
  seed: number,
  tick: number,
  definition: CivilizationDefinitionPort
) {
  return validateSave({
    schemaVersion: 7,
    contentVersion: content.contentVersion,
    rulesetVersion: content.rulesetVersion,
    seed,
    tick,
    fractionalTicks: value.fractionalTicks,
    delivered: value.delivered,
    deliveredByItem: value.deliveredByItem,
    nextItemId: value.nextItemId,
    buildings: value.buildings,
    deliveryRecords: value.deliveryRecords,
    buildingRuntime: value.buildingRuntime,
    progression: value.progression
  }, content, definition.worldBounds);
}

export function validateV8Counters(value: Record<string, unknown>): { readonly seed: number; readonly tick: number; readonly nextEventId: number } {
  return {
    seed: requireUint32(value.seed, "saveV8.seed"),
    tick: requireNonNegativeInteger(value.tick, "saveV8.tick"),
    nextEventId: requirePositiveInteger(value.nextEventId, "saveV8.nextEventId")
  };
}

export function validateV8EraReferences(
  value: Record<string, unknown>,
  definition: CivilizationDefinitionPort
): {
  readonly activeEraId: EraId;
  readonly readyEraId: EraId | null;
  readonly completedTechnologyIds: CivilizationState["completedTechnologyIds"];
  readonly grantedCapabilityIds: CivilizationState["grantedCapabilityIds"];
  readonly activeObjectiveIds: CivilizationState["activeObjectiveIds"];
} {
  const activeEraId = value.activeEraId;
  if (typeof activeEraId !== "string") throw new Error("Invalid saveV8.activeEraId");
  if (activeEraId !== definition.transition.fromEraId && activeEraId !== definition.transition.toEraId) throw new Error("Invalid saveV8.activeEraId");
  const readyEraId = value.readyEraId;
  if (readyEraId !== null && readyEraId !== definition.transition.toEraId) throw new Error("Invalid saveV8.readyEraId");
  if (activeEraId === definition.transition.toEraId && readyEraId !== null) throw new Error("Completed era cannot remain ready");
  const completedTechnologyIds = validateIds(value.completedTechnologyIds, "technology fact");
  if (completedTechnologyIds.some((id) => id !== definition.transition.requiredTechnologyId)) throw new Error("SaveGame V8 contains an unknown technology");
  const grantedCapabilityIds = validateIds(value.grantedCapabilityIds, "capability grant");
  const activeObjectiveIds = validateIds(value.activeObjectiveIds, "objective grant");
  if (grantedCapabilityIds.some((id) => !definition.transition.grantedCapabilityIds.some((approved) => approved === id)) || activeObjectiveIds.some((id) => !definition.transition.grantedObjectiveIds.some((approved) => approved === id))) throw new Error("SaveGame V8 contains an unapproved grant");
  const complete = activeEraId === definition.transition.toEraId;
  const completeGrants = grantedCapabilityIds.length === definition.transition.grantedCapabilityIds.length && activeObjectiveIds.length === definition.transition.grantedObjectiveIds.length;
  if (complete !== completeGrants || (!complete && (grantedCapabilityIds.length !== 0 || activeObjectiveIds.length !== 0))) throw new Error("SaveGame V8 era grants do not match active era");
  return {
    activeEraId: activeEraId as EraId,
    readyEraId: readyEraId === null ? null : readyEraId as EraId,
    completedTechnologyIds: completedTechnologyIds as CivilizationState["completedTechnologyIds"],
    grantedCapabilityIds: grantedCapabilityIds as CivilizationState["grantedCapabilityIds"],
    activeObjectiveIds: activeObjectiveIds as CivilizationState["activeObjectiveIds"]
  };
}

function validateIds(value: unknown, label: string): string[] {
  const values = requireArray(value, `saveV8.${label}`).map((candidate) => {
    if (typeof candidate !== "string" || candidate.length === 0) throw new Error(`Invalid ${label}`);
    return candidate;
  });
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${label}`);
  return values;
}
