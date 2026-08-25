import type { CivilizationDefinitionPort } from "@fluxloom/sim";
import {
  CURRENT_PLAYER_CONTENT_PROFILE_ID as MVP_CONTENT_PROFILE_ID,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION,
  CURRENT_PLAYER_DECLARED_STABLE_IDS as MVP_DECLARED_STABLE_IDS,
  CURRENT_PLAYER_SCENARIO_ID as MVP_SCENARIO_ID,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY as MVP_TECHNOLOGY
} from "../runtime/current-player-content";

const STABLE_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;
const FORBIDDEN_STABLE_ID =
  /^(?:technology-branch\.fireseed|construction-stage\.|asset\.mvp\.placeholder\.)/;

export const MVP_TECHNOLOGY_ID = MVP_TECHNOLOGY.id;
export const MVP_HUB_ID = MVP_CIVILIZATION_DEFINITION.headquarters.id;
export const MVP_OUTPOST_ID = MVP_CIVILIZATION_DEFINITION.settlement.id;
export const MVP_HQ_SUPPLY_ID =
  MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId;
export const MVP_OUTPOST_SUPPLY_ID =
  MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId;
export const MVP_HQ_PROJECT_ID =
  MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId;
export const MVP_OUTPOST_PROJECT_ID =
  MVP_CIVILIZATION_DEFINITION.settlement.project.projectId;

export function validateMvpIdentity(
  definition: CivilizationDefinitionPort
): void {
  if (definition.scenarioId !== MVP_SCENARIO_ID) {
    throw new Error(`scenarioId is not the approved MVP scenario: ${definition.scenarioId}`);
  }
  const actualStableIds = collectStableIds(definition);
  validateStableIds(actualStableIds, "MVP civilization definition");
  assertExactIds(
    actualStableIds,
    MVP_DECLARED_STABLE_IDS,
    "MVP approved stable IDs"
  );
}

function collectStableIds(
  definition: CivilizationDefinitionPort
): readonly string[] {
  return [
    MVP_CONTENT_PROFILE_ID,
    definition.scenarioId,
    definition.initialEraId,
    definition.transition.toEraId,
    MVP_TECHNOLOGY_ID,
    definition.headquarters.id,
    definition.headquarters.initialLevelId,
    definition.headquarters.awakenedLevelId,
    definition.headquarters.project.projectId,
    definition.settlement.id,
    definition.settlement.dormantStageId,
    definition.settlement.outpostStageId,
    definition.headquarters.project.targetId,
    definition.settlement.sustainedSupply.targetId,
    definition.settlement.project.projectId,
    ...definition.transition.grantedCapabilityIds,
    ...definition.transition.grantedObjectiveIds
  ];
}

export function validateStableIds(
  ids: readonly string[],
  label: string
): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (!STABLE_ID.test(id) || FORBIDDEN_STABLE_ID.test(id)) {
      throw new Error(`${label} contains an invalid or forbidden stable ID ${id}`);
    }
    if (seen.has(id)) {
      throw new Error(`${label} contains duplicate stable ID ${id}`);
    }
    seen.add(id);
  }
}

export function assertExactIds(
  actual: readonly string[],
  expected: readonly string[],
  label: string
): void {
  if (!sameStringArray([...actual].sort(), [...expected].sort())) {
    throw new Error(
      `${label} drifted: expected ${JSON.stringify([...expected].sort())}, got ${JSON.stringify([...actual].sort())}`
    );
  }
}

export function sameStringArray(
  actual: readonly string[],
  expected: readonly string[]
): boolean {
  return (
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  );
}
