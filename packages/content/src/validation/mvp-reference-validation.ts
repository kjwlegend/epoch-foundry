import type { CivilizationDefinitionPort } from "@fluxloom/sim";
import {
  CURRENT_PLAYER_FRONTIER_ERA_METADATA as MVP_FRONTIER_ERA_METADATA,
  CURRENT_PLAYER_FRONTIER_FACTS as MVP_FRONTIER_FACTS,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY as MVP_TECHNOLOGY
} from "../runtime/current-player-content";
import { FIRESEED_CURRENT_TECHNOLOGY_IDS } from "../eras/fireseed/technology-current-executable";
import {
  MVP_HQ_PROJECT_ID,
  MVP_HQ_SUPPLY_ID,
  MVP_HUB_ID,
  MVP_OUTPOST_ID,
  MVP_OUTPOST_PROJECT_ID,
  MVP_OUTPOST_SUPPLY_ID,
  MVP_TECHNOLOGY_ID,
  sameStringArray
} from "./mvp-identity-validation";

export function validateMvpReferences(
  definition: CivilizationDefinitionPort
): void {
  validateTechnologyReference();
  validateHeadquartersReferences(definition);
  validateSettlementReferences(definition);
  validateTransitionReferences(definition);
}

function validateTechnologyReference(): void {
  if (
    MVP_TECHNOLOGY.id !== MVP_TECHNOLOGY_ID ||
    MVP_TECHNOLOGY.eraId !== "era.fireseed" ||
    MVP_TECHNOLOGY.prerequisiteTechnologyIds.length !== 0
  ) {
    throw new Error(
      `${MVP_TECHNOLOGY_ID} must be the root Fireseed technology`
    );
  }
  if (
    MVP_TECHNOLOGY.grants.projectIds.length !== 1 ||
    MVP_TECHNOLOGY.grants.projectIds[0] !== MVP_HQ_PROJECT_ID ||
    MVP_TECHNOLOGY.grants.capabilityIds.length !== 0 ||
    MVP_TECHNOLOGY.grants.buildingIds.length !== 0 ||
    MVP_TECHNOLOGY.grants.recipeIds.length !== 0 ||
    MVP_TECHNOLOGY.grants.objectiveIds.length !== 0
  ) {
    throw new Error(
      `${MVP_TECHNOLOGY_ID}.grants must grant only ${MVP_HQ_PROJECT_ID}`
    );
  }
}

function validateHeadquartersReferences(
  definition: CivilizationDefinitionPort
): void {
  const headquarters = definition.headquarters;
  if (
    headquarters.id !== MVP_HUB_ID ||
    headquarters.buildingId !== "building.hub" ||
    headquarters.initialLevelId !== "headquarters-level.fireseed-core" ||
    headquarters.awakenedLevelId !== "headquarters-level.fireseed-awakened" ||
    headquarters.requiredTechnologyId !== MVP_TECHNOLOGY_ID
  ) {
    throw new Error("MVP headquarters references drifted");
  }
  const project = headquarters.project;
  if (
    project.projectId !== MVP_HQ_PROJECT_ID ||
    project.targetId !== MVP_HQ_SUPPLY_ID
  ) {
    throw new Error(`${MVP_HQ_PROJECT_ID} has invalid target references`);
  }
}

function validateSettlementReferences(
  definition: CivilizationDefinitionPort
): void {
  const settlement = definition.settlement;
  if (
    settlement.id !== MVP_OUTPOST_ID ||
    settlement.definitionId !== MVP_OUTPOST_ID ||
    settlement.dormantStageId !== "settlement-stage.dormant" ||
    settlement.outpostStageId !== "settlement-stage.outpost"
  ) {
    throw new Error("MVP settlement references drifted");
  }
  if (
    settlement.project.projectId !== MVP_OUTPOST_PROJECT_ID ||
    settlement.project.targetId !== MVP_OUTPOST_SUPPLY_ID ||
    settlement.sustainedSupply.targetId !== MVP_OUTPOST_SUPPLY_ID
  ) {
    throw new Error(
      `${MVP_OUTPOST_PROJECT_ID} and sustained supply must share ${MVP_OUTPOST_SUPPLY_ID}`
    );
  }
}

function validateTransitionReferences(
  definition: CivilizationDefinitionPort
): void {
  const transition = definition.transition;
  if (
    transition.fromEraId !== MVP_FRONTIER_ERA_METADATA.fromEraId ||
    transition.toEraId !== MVP_FRONTIER_ERA_METADATA.toEraId ||
    transition.requiredTechnologyId !== MVP_TECHNOLOGY_ID ||
    !sameStringArray(
      transition.requiredTechnologyIds ?? [],
      FIRESEED_CURRENT_TECHNOLOGY_IDS
    ) ||
    transition.requiredHeadquartersLevelId !==
      "headquarters-level.fireseed-awakened" ||
    transition.requiredSettlementStageId !== "settlement-stage.outpost" ||
    transition.sustainedSupplyTargetId !== MVP_OUTPOST_SUPPLY_ID
  ) {
    throw new Error("Frontier transition prerequisites drifted");
  }
  if (!MVP_FRONTIER_ERA_METADATA.requiresPlayerConfirmation) {
    throw new Error("Frontier transition must require player confirmation");
  }
  if (
    !sameStringArray(transition.grantedCapabilityIds, [
      "capability.frontier.outpost-operations"
    ]) ||
    !sameStringArray(transition.grantedObjectiveIds, [
      "objective.frontier.maintain-outpost"
    ])
  ) {
    throw new Error(
      "Frontier transition must grant exactly one capability and one objective"
    );
  }
  assertFrontierTechnologyFacts(transition);
}

function assertFrontierTechnologyFacts(
  definition: CivilizationDefinitionPort["transition"]
): void {
  if (
    MVP_FRONTIER_FACTS.length !== FIRESEED_CURRENT_TECHNOLOGY_IDS.length ||
    MVP_FRONTIER_FACTS.some((fact, index) =>
      fact.kind !== "technology.completed" ||
      fact.technologyId !== FIRESEED_CURRENT_TECHNOLOGY_IDS[index]
    ) ||
    !sameStringArray(
      definition.requiredTechnologyIds ?? [],
      FIRESEED_CURRENT_TECHNOLOGY_IDS
    )
  ) {
    throw new Error(
      "Frontier transition must read exactly all executable Fireseed technologies"
    );
  }
}
