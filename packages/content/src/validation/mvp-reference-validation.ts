import type { CivilizationDefinitionPort } from "@fluxloom/sim";
import {
  MVP_FRONTIER_ERA_METADATA,
  MVP_FRONTIER_FACTS,
  MVP_TECHNOLOGY
} from "../mvp/fireseed-frontier-mvp-content";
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
  assertFourFrontierFacts(transition);
}

function assertFourFrontierFacts(
  definition: CivilizationDefinitionPort["transition"]
): void {
  const [technology, headquarters, settlement, supply] = MVP_FRONTIER_FACTS;
  if (
    technology.kind !== "technology.completed" ||
    technology.technologyId !== definition.requiredTechnologyId ||
    headquarters.kind !== "headquarters.awakened" ||
    headquarters.levelId !== definition.requiredHeadquartersLevelId ||
    settlement.kind !== "settlement.outpost" ||
    settlement.stageId !== definition.requiredSettlementStageId ||
    supply.kind !== "supply.qualified" ||
    supply.targetId !== definition.sustainedSupplyTargetId ||
    supply.targetRatePerMinute !== 18 ||
    supply.measurementWindowTicks !== 400 ||
    supply.qualificationTicks !== 200 ||
    supply.graceTicks !== 80
  ) {
    throw new Error(
      "Frontier transition must read exactly four independent automatic facts"
    );
  }
}
