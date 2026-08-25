import {
  civilizationTransitionTechnologyIds,
  type CivilizationDefinitionPort
} from "./civilization-definition";
import type {
  CivilizationEvent,
  CivilizationState,
  CivilizationTechnologyId
} from "./civilization-model";
import type { ObjectiveId, SimulationContent } from "./simulation-model";
import type {
  ObjectiveTechnologyMapping,
  ObjectiveTechnologyMappingPort
} from "./civilization-logistics-bridge-composition";
import type { MutableCivilizationState } from "../systems/civilization-state";

const EMPTY_MAPPING: ObjectiveTechnologyMappingPort = Object.freeze({
  mappings: Object.freeze([])
});

export function emptyObjectiveTechnologyMapping(): ObjectiveTechnologyMappingPort {
  return EMPTY_MAPPING;
}

/**
 * Validates only the shape and declared references. It deliberately does not
 * manufacture a technology fact or expose a completion command.
 */
export function validateObjectiveTechnologyMappingPort(
  port: ObjectiveTechnologyMappingPort,
  content: SimulationContent,
  definition: CivilizationDefinitionPort
): ObjectiveTechnologyMappingPort {
  if (!port || typeof port !== "object" || !Array.isArray(port.mappings) ||
      !sameKeys(port, ["mappings"])) {
    throw new Error("objective technology mapping requires mappings");
  }
  const objectives = new Set(content.objectives.map((objective) => objective.id));
  const seenObjectives = new Set<string>();
  const seenTechnologies = new Set<string>();
  const mappings: ObjectiveTechnologyMapping[] = [];
  for (const mapping of port.mappings) {
    if (!mapping || typeof mapping !== "object" || !sameKeys(mapping, ["objectiveId", "technologyId"]) ||
        typeof mapping.objectiveId !== "string" || typeof mapping.technologyId !== "string") {
      throw new Error("objective technology mapping entry is invalid");
    }
    if (!objectives.has(mapping.objectiveId as ObjectiveId)) {
      throw new Error(`objective technology mapping references unknown objective ${mapping.objectiveId}`);
    }
    if (seenObjectives.has(mapping.objectiveId)) {
      throw new Error(`objective technology mapping repeats objective ${mapping.objectiveId}`);
    }
    if (seenTechnologies.has(mapping.technologyId)) {
      throw new Error(`objective technology mapping repeats technology ${mapping.technologyId}`);
    }
    if (mapping.technologyId !== definition.transition.requiredTechnologyId) {
      throw new Error("objective technology mapping references an undeclared technology");
    }
    seenObjectives.add(mapping.objectiveId);
    seenTechnologies.add(mapping.technologyId);
    mappings.push(Object.freeze({ objectiveId: mapping.objectiveId, technologyId: mapping.technologyId }));
  }
  mappings.sort((first, second) => compareAscii(String(first.objectiveId), String(second.objectiveId)) || compareAscii(first.technologyId, second.technologyId));
  return Object.freeze({ mappings: Object.freeze(mappings) });
}

function sameKeys(value: object, expectedKeys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...expectedKeys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

export interface ResearchProjectionResult {
  readonly projectedTechnologyIds: readonly CivilizationTechnologyId[];
  readonly events: readonly CivilizationEvent[];
}

/**
 * Projects the authoritative timed-research completion needed by the current
 * civilization transition. Objective milestones are deliberately not read.
 */
export function projectCompletedResearchToCivilization(
  completedTechnologyIds: readonly CivilizationTechnologyId[],
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  events: CivilizationEvent[]
): ResearchProjectionResult {
  const projectedTechnologyIds = civilizationTransitionTechnologyIds(definition)
    .filter((technologyId) =>
      completedTechnologyIds.includes(technologyId) &&
      !state.completedTechnologyIds.includes(technologyId)
    );
  if (projectedTechnologyIds.length === 0) {
    return { projectedTechnologyIds: [], events };
  }
  state.completedTechnologyIds = [
    ...state.completedTechnologyIds,
    ...projectedTechnologyIds
  ].sort() as typeof state.completedTechnologyIds;
  for (const technologyId of projectedTechnologyIds) {
    events.push({ type: "technology.completed", technologyId });
  }
  return { projectedTechnologyIds, events };
}

/** Applies only already-completed base objectives to the Civ draft. */
export function projectCompletedObjectivesToTechnology(
  progression: Readonly<{ completedObjectiveIds: ReadonlySet<string> }>,
  state: MutableCivilizationState,
  mapping: ObjectiveTechnologyMappingPort,
  events: CivilizationEvent[]
): ResearchProjectionResult {
  const projected: CivilizationTechnologyId[] = [];
  for (const entry of mapping.mappings) {
    if (!progression.completedObjectiveIds.has(entry.objectiveId)) continue;
    if (state.completedTechnologyIds.includes(entry.technologyId)) continue;
    state.completedTechnologyIds = [...state.completedTechnologyIds, entry.technologyId].sort() as typeof state.completedTechnologyIds;
    projected.push(entry.technologyId);
    events.push({ type: "technology.completed", technologyId: entry.technologyId });
  }
  return { projectedTechnologyIds: projected, events };
}

export function mappingIsSatisfied(
  state: CivilizationState,
  mapping: ObjectiveTechnologyMappingPort,
  objectiveIds: ReadonlySet<string>
): boolean {
  const mappedTechnologyIds = new Set(mapping.mappings.map((entry) => entry.technologyId));
  return mapping.mappings.every((entry) =>
    objectiveIds.has(entry.objectiveId) === state.completedTechnologyIds.includes(entry.technologyId)
  ) && state.completedTechnologyIds.every((technologyId) => mappedTechnologyIds.has(technologyId));
}

function compareAscii(first: string, second: string): number {
  const length = Math.min(first.length, second.length);
  for (let index = 0; index < length; index += 1) {
    const a = first.charCodeAt(index);
    const b = second.charCodeAt(index);
    if (a !== b) return a < b ? -1 : 1;
  }
  return first.length - second.length;
}
