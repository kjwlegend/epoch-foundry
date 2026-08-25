import {
  validateCivilizationLogisticsBridgeDefinition,
  validateObjectiveTechnologyMappingPort,
  type CivilizationLogisticsBridgeComposition,
  type CivilizationLogisticsBridgeDefinitionPort,
  type SimulationCivilizationBridgeOptions,
  type SimulationContent
} from "@fluxloom/sim";
import {
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING as MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS as MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  CURRENT_PLAYER_SIMULATION_CONTENT as MVP_SIMULATION_CONTENT
} from "../bridges/current-simulation-options";
import {
  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO,
  type CurrentPlayerScenarioFixture as MvpScenarioFixture
} from "../scenarios/current-player-scenario";
import {
  validateMvpCivilizationLogisticsBridge
} from "./mvp-civilization-bridge-validation";

/**
 * Validates the complete Content-to-Sim composition seam. Content owns the
 * concrete MVP values; Sim owns the port shape, factory and runtime checks.
 */
export function validateMvpCivilizationComposition(
  simulationContent: SimulationContent,
  scenario: MvpScenarioFixture,
  definition: CivilizationLogisticsBridgeDefinitionPort,
  composition: CivilizationLogisticsBridgeComposition,
  options: SimulationCivilizationBridgeOptions
): SimulationCivilizationBridgeOptions {
  assertSimulationContentInput(simulationContent);
  assertScenarioInput(scenario);
  assertDefinitionInput(definition);
  assertCompositionInput(composition);
  assertOptionsInput(options);

  validateMvpCivilizationLogisticsBridge(
    definition,
    scenario,
    simulationContent
  );
  validateCivilizationLogisticsBridgeDefinition(definition, simulationContent);

  assertExactValue(
    simulationContent,
    MVP_SIMULATION_CONTENT,
    "MVP SimulationContent"
  );
  assertExactValue(scenario, MVP_SCENARIO, "MVP scenario");
  assertExactValue(
    definition,
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
    "MVP bridge definition"
  );

  if (!options || typeof options !== "object") {
    throw new Error("MVP civilization bridge options are required");
  }
  if (!composition || typeof composition !== "object") {
    throw new Error("MVP civilization bridge composition is required");
  }

  assertDeepFrozenAndOwned(
    composition,
    "MVP civilization bridge composition"
  );
  assertDeepFrozenAndOwned(options, "MVP civilization bridge options");
  assertExactValue(
    composition,
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
    "MVP bridge composition"
  );
  assertExactValue(
    composition.definition,
    definition,
    "MVP bridge composition definition"
  );

  if (options.composition !== composition) {
    throw new Error(
      "MVP civilization bridge options must use the supplied composition"
    );
  }
  if (!options.objectiveTechnologyMapping) {
    throw new Error(
      "MVP civilization bridge options require the canonical objective mapping"
    );
  }

  const normalizedMapping = validateObjectiveTechnologyMappingPort(
    options.objectiveTechnologyMapping,
    simulationContent,
    definition
  );
  assertExactValue(
    normalizedMapping,
    MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
    "MVP objective technology mapping"
  );
  assertExactValue(
    options.objectiveTechnologyMapping,
    MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
    "MVP supplied objective technology mapping"
  );
  assertExactValue(
    options,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    "MVP bridge options"
  );

  const mappedObjectiveId =
    MVP_OBJECTIVE_TECHNOLOGY_MAPPING.mappings[0]?.objectiveId;
  if (!mappedObjectiveId) {
    throw new Error("MVP objective technology mapping must be a singleton");
  }
  const matchingObjectives = simulationContent.objectives.filter(
    (objective) => objective.id === mappedObjectiveId
  );
  if (matchingObjectives.length !== 1) {
    throw new Error(
      "MVP objective technology mapping requires exactly one matching objective"
    );
  }

  return options;
}

function assertSimulationContentInput(value: unknown): void {
  assertObjectInput(value, "SimulationContent");
  assertArrayField(value, "buildings", "SimulationContent");
  assertArrayField(value, "itemIds", "SimulationContent");
  assertArrayField(value, "objectives", "SimulationContent");
  assertArrayField(value, "recipes", "SimulationContent");
}

function assertScenarioInput(value: unknown): void {
  assertObjectInput(value, "MVP scenario");
  for (const field of [
    "id",
    "version",
    "contentVersion",
    "rulesetVersion",
    "worldGenerationVersion",
    "seed",
    "playableBounds",
    "hub",
    "outpost",
    "requiredWoodSource"
  ]) {
    assertField(value, field, "MVP scenario");
  }
}

function assertDefinitionInput(value: unknown): void {
  assertObjectInput(value, "MVP bridge definition");
  for (const field of [
    "contentVersion",
    "rulesetVersion",
    "worldGenerationVersion",
    "scenarioId",
    "scenarioVersion",
    "worldBounds",
    "initialEraId",
    "transition",
    "headquarters",
    "settlement",
    "receiverBindings"
  ]) {
    assertField(value, field, "MVP bridge definition");
  }
}

function assertCompositionInput(value: unknown): void {
  assertObjectInput(value, "MVP bridge composition");
  assertExactKeys(value, ["definition", "receivers"], "MVP bridge composition");
  assertArrayField(value, "receivers", "MVP bridge composition");
  assertField(value, "definition", "MVP bridge composition");
}

function assertOptionsInput(value: unknown): void {
  assertObjectInput(value, "MVP bridge options");
  assertExactKeys(
    value,
    ["composition", "objectiveTechnologyMapping"],
    "MVP bridge options"
  );
  assertField(value, "composition", "MVP bridge options");
  assertField(value, "objectiveTechnologyMapping", "MVP bridge options");
}

function assertObjectInput(value: unknown, label: string): asserts value is object {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be a non-null object`);
  }
}

function assertField(value: object, field: string, label: string): void {
  if (!Object.prototype.hasOwnProperty.call(value, field)) {
    throw new Error(`${label} is missing ${field}`);
  }
}

function assertArrayField(value: object, field: string, label: string): void {
  assertField(value, field, label);
  if (!Array.isArray((value as Record<string, unknown>)[field])) {
    throw new Error(`${label}.${field} must be an array`);
  }
}

function assertExactKeys(
  value: object,
  expectedKeys: readonly string[],
  label: string
): void {
  const actualKeys = Object.keys(value).sort();
  const sortedExpectedKeys = [...expectedKeys].sort();
  if (
    actualKeys.length !== sortedExpectedKeys.length ||
    actualKeys.some((key, index) => key !== sortedExpectedKeys[index])
  ) {
    throw new Error(`${label} has unexpected fields`);
  }
}

function assertDeepFrozenAndOwned(value: unknown, label: string): void {
  const seen = new Set<object>();

  const visit = (current: unknown): void => {
    if (!current || typeof current !== "object") return;
    if (seen.has(current)) {
      throw new Error(`${label} contains a shared object alias`);
    }
    seen.add(current);
    if (!Object.isFrozen(current)) {
      throw new Error(`${label} must be deeply frozen`);
    }
    for (const child of Object.values(current)) visit(child);
  };

  visit(value);
}

function assertExactValue(
  actual: unknown,
  expected: unknown,
  label: string
): void {
  if (!sameValue(actual, expected)) {
    throw new Error(`${label} drifted`);
  }
}

function sameValue(actual: unknown, expected: unknown): boolean {
  if (Object.is(actual, expected)) return true;
  if (!actual || !expected || typeof actual !== "object" || typeof expected !== "object") {
    return false;
  }
  if (Array.isArray(actual) !== Array.isArray(expected)) return false;
  const actualKeys = Object.keys(actual).sort();
  const expectedKeys = Object.keys(expected).sort();
  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index])
  ) {
    return false;
  }
  return actualKeys.every((key) =>
    sameValue(
      (actual as Record<string, unknown>)[key],
      (expected as Record<string, unknown>)[key]
    )
  );
}
