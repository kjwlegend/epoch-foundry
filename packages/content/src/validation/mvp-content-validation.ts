import {
  validateCivilizationDefinition,
  type CivilizationDefinitionPort,
  type SimulationContent
} from "@fluxloom/sim";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../runtime/current-player-content";
import {
  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO,
  type CurrentPlayerScenarioFixture as MvpScenarioFixture,
  type CurrentPlayerScenarioValidationEvidence as MvpScenarioValidationEvidence
} from "../scenarios/current-player-scenario";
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
