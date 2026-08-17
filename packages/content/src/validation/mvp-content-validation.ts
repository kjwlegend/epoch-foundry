import {
  validateCivilizationDefinition,
  type CivilizationDefinitionPort,
  type SimulationContent
} from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_DEFINITION
} from "../mvp/fireseed-frontier-mvp-content";
import {
  MVP_SCENARIO,
  type MvpScenarioFixture,
  type MvpScenarioValidationEvidence
} from "../mvp/fireseed-frontier-mvp-scenario";
import {
  validateMvpBalance,
  validateMvpRecipe
} from "./mvp-balance-validation";
import { validateMvpClearance } from "./mvp-clearance-validation";
import { validateMvpIdentity } from "./mvp-identity-validation";
import { validateMvpReferences } from "./mvp-reference-validation";
import { validateMvpScenarioStructure } from "./mvp-scenario-validation";

/**
 * The single MVP validation entry point. Sim owns the runtime port schema;
 * Content owns the concrete values and the bounded scenario evidence.
 */
export function validateMvpContentAndScenario(
  definition: CivilizationDefinitionPort = MVP_CIVILIZATION_DEFINITION,
  scenario: MvpScenarioFixture = MVP_SCENARIO,
  simulationContent: SimulationContent
): MvpScenarioValidationEvidence {
  validateCivilizationDefinition(definition);
  validateMvpIdentity(definition);
  validateMvpReferences(definition);
  validateMvpBalance(definition);
  validateMvpRecipe(simulationContent);
  const geometry = validateMvpScenarioStructure(definition, scenario);
  return validateMvpClearance(scenario, geometry, simulationContent);
}
