import type {
  CivilizationAdvancedEraRequirement,
  CivilizationDefinitionPort
} from "../domain/civilization-definition";
import { civilizationTransitionTechnologyIds } from "../domain/civilization-definition";

export function validateCivilizationDefinition(
  definition: CivilizationDefinitionPort
): void {
  if (!definition || typeof definition !== "object") {
    throw new Error("Civilization definition is required");
  }
  if (!definition.contentVersion || !definition.rulesetVersion || !definition.scenarioId) {
    throw new Error("Civilization definition versions and scenario are required");
  }
  if (!Number.isSafeInteger(definition.worldGenerationVersion) || definition.worldGenerationVersion < 0) {
    throw new Error("Civilization definition world generation version is invalid");
  }
  if (!Number.isSafeInteger(definition.scenarioVersion) || definition.scenarioVersion < 0) {
    throw new Error("Civilization definition scenario version is invalid");
  }
  validateBounds(definition);
  if (definition.initialEraId !== definition.transition.fromEraId) {
    throw new Error("Civilization initial era must match the transition source");
  }
  if (definition.transition.fromEraId === definition.transition.toEraId) {
    throw new Error("Civilization transition must change era");
  }
  if (definition.transition.requiredTechnologyId !== definition.headquarters.requiredTechnologyId ||
      definition.transition.requiredHeadquartersLevelId !== definition.headquarters.awakenedLevelId ||
      definition.transition.requiredSettlementStageId !== definition.settlement.outpostStageId) {
    throw new Error("Civilization transition prerequisites do not match the declared projects");
  }
  if (definition.transition.sustainedSupplyTargetId !== definition.settlement.sustainedSupply.targetId) {
    throw new Error("Era transition supply target is not the settlement supply target");
  }
  if (new Set(definition.transition.grantedCapabilityIds).size !== definition.transition.grantedCapabilityIds.length ||
      new Set(definition.transition.grantedObjectiveIds).size !== definition.transition.grantedObjectiveIds.length ||
      definition.transition.grantedCapabilityIds.some((id) => !id.startsWith("capability.")) ||
      definition.transition.grantedObjectiveIds.some((id) => !id.startsWith("objective."))) {
    throw new Error("Civilization transition grants are invalid");
  }
  if (!definition.transition.requiredTechnologyId.startsWith("technology.")) {
    throw new Error("Civilization transition technology reference is invalid");
  }
  const transitionTechnologyIds = civilizationTransitionTechnologyIds(definition);
  if (
    transitionTechnologyIds.length === 0 ||
    new Set(transitionTechnologyIds).size !== transitionTechnologyIds.length ||
    transitionTechnologyIds.some((id) => !id.startsWith("technology.")) ||
    !transitionTechnologyIds.includes(definition.transition.requiredTechnologyId)
  ) {
    throw new Error("Civilization transition technology set is invalid");
  }
  validateAdvancedTransitions(definition);
  validateBlockedEraQualifications(definition);
  validateProject(definition.headquarters.project);
  validateProject(definition.settlement.project);
  if (definition.headquarters.project.targetId === definition.settlement.project.targetId) {
    throw new Error("Construction targets must be distinct");
  }
  if (definition.headquarters.project.projectId === definition.settlement.project.projectId) {
    throw new Error("Construction projects must be distinct");
  }
  if (definition.settlement.project.targetId !== definition.settlement.sustainedSupply.targetId) {
    throw new Error("Settlement construction and sustained phases must share their target identity");
  }
  const supply = definition.settlement.sustainedSupply;
  if (!Number.isSafeInteger(supply.measurementWindowTicks) || supply.measurementWindowTicks <= 0 ||
      !Number.isSafeInteger(supply.qualificationTicks) || supply.qualificationTicks <= 0 ||
      !Number.isSafeInteger(supply.graceTicks) || supply.graceTicks < 0 ||
      !Number.isSafeInteger(supply.targetRatePerMinute) || supply.targetRatePerMinute <= 0) {
    throw new Error("Civilization sustained supply definition is invalid");
  }
}

function validateAdvancedTransitions(
  definition: CivilizationDefinitionPort
): void {
  let expectedFromEraId = definition.transition.toEraId;
  const transitionIds = new Set<string>();
  const eraIds = new Set<string>([
    definition.transition.fromEraId,
    definition.transition.toEraId
  ]);
  for (const transition of definition.advancedTransitions ?? []) {
    if (
      !transition.transitionId.startsWith("era-transition.") ||
      transitionIds.has(transition.transitionId) ||
      transition.fromEraId !== expectedFromEraId ||
      transition.fromEraId === transition.toEraId ||
      eraIds.has(transition.toEraId)
    ) {
      throw new Error("Civilization advanced era transition chain is invalid");
    }
    transitionIds.add(transition.transitionId);
    eraIds.add(transition.toEraId);
    expectedFromEraId = transition.toEraId;
    if (transition.automaticFacts.length === 0) {
      throw new Error("Civilization advanced era transition has no facts");
    }
    validateAdvancedFacts(transition.automaticFacts);
    const grants = transition.commitGrants;
    const grantedContentIds = [
      ...grants.buildingIds,
      ...grants.revealedResourceNodeIds,
      ...grants.capabilityIds
    ];
    if (
      new Set(grantedContentIds).size !== grantedContentIds.length ||
      !grants.initialSelectedTechnologyId.startsWith("technology.") ||
      grants.buildingIds.some((id) => !id.startsWith("building.")) ||
      grants.revealedResourceNodeIds.some(
        (id) => !id.startsWith("resource-node.")
      ) ||
      grants.capabilityIds.some((id) => !id.startsWith("capability."))
    ) {
      throw new Error("Civilization advanced era transition grants are invalid");
    }
  }
}

function validateBlockedEraQualifications(
  definition: CivilizationDefinitionPort
): void {
  const executableTransitionIds = new Set(
    (definition.advancedTransitions ?? []).map(({ transitionId }) => transitionId)
  );
  const activeEraIds = new Set([
    definition.transition.fromEraId,
    definition.transition.toEraId,
    ...(definition.advancedTransitions ?? []).map(({ toEraId }) => toEraId)
  ]);
  const qualificationIds = new Set<string>();
  for (const qualification of definition.blockedEraQualifications ?? []) {
    if (
      !qualification.transitionId.startsWith("era-transition.") ||
      executableTransitionIds.has(qualification.transitionId) ||
      qualificationIds.has(qualification.transitionId) ||
      !activeEraIds.has(qualification.fromEraId) ||
      activeEraIds.has(qualification.toEraId) ||
      qualification.fromEraId === qualification.toEraId ||
      qualification.authorizationAvailable !== false ||
      qualification.automaticFacts.length === 0
    ) {
      throw new Error("Civilization blocked era qualification is invalid");
    }
    qualificationIds.add(qualification.transitionId);
    validateAdvancedFacts(qualification.automaticFacts);
  }
}

function validateAdvancedFacts(
  facts: readonly CivilizationAdvancedEraRequirement[]
): void {
  for (const fact of facts) {
    if (
      (fact.kind === "technology.completed" &&
        !fact.technologyId.startsWith("technology.")) ||
      (fact.kind === "building.placed" &&
        (!fact.buildingId.startsWith("building.") ||
          !Number.isSafeInteger(fact.minimumCount) ||
          fact.minimumCount <= 0)) ||
      ((fact.kind === "headquarters.delivery-total" ||
        fact.kind === "headquarters.cumulative-delivered-at-least") &&
        (!fact.itemId.startsWith("item.") ||
          !Number.isSafeInteger(fact.amount) ||
          fact.amount <= 0))
    ) {
      throw new Error("Civilization advanced era fact is invalid");
    }
  }
}

function validateProject(
  project: CivilizationDefinitionPort["headquarters"]["project"]
): void {
  if (!project.projectId || !project.targetId || !Number.isSafeInteger(project.completionTicks) || project.completionTicks <= 0) {
    throw new Error("Civilization project definition is invalid");
  }
  if (project.cost.length === 0 || project.cost.some((stack) =>
    !stack.itemId || !Number.isSafeInteger(stack.amount) || stack.amount <= 0
  )) {
    throw new Error("Civilization project cost is invalid");
  }
  if (new Set(project.cost.map((stack) => stack.itemId)).size !== project.cost.length) {
    throw new Error("Civilization project cost contains duplicate items");
  }
}

function validateBounds(definition: CivilizationDefinitionPort): void {
  const bounds = definition.worldBounds;
  if (![bounds.minX, bounds.maxX, bounds.minY, bounds.maxY].every(Number.isSafeInteger) ||
      bounds.minX > bounds.maxX || bounds.minY > bounds.maxY) {
    throw new Error("Civilization world bounds are invalid");
  }
  const positions = [definition.headquarters.position, definition.settlement.position];
  if (positions.some((position) =>
    !Number.isSafeInteger(position.x) || !Number.isSafeInteger(position.y) ||
    position.x < bounds.minX || position.x > bounds.maxX ||
    position.y < bounds.minY || position.y > bounds.maxY
  )) {
    throw new Error("Civilization position is outside world bounds");
  }
  if (definition.headquarters.position.x === definition.settlement.position.x && definition.headquarters.position.y === definition.settlement.position.y) {
    throw new Error("Civilization HQ and settlement anchors overlap");
  }
  validateFootprint(definition.headquarters.position, definition.headquarters.footprint, bounds, "headquarters");
  validateFootprint(definition.settlement.position, definition.settlement.footprint, bounds, "settlement");
  const headquartersCells = occupiedCells(definition.headquarters.position, definition.headquarters.footprint);
  const settlementCells = occupiedCells(definition.settlement.position, definition.settlement.footprint);
  if ([...settlementCells].some((cell) => headquartersCells.has(cell))) throw new Error("Civilization HQ and settlement footprints overlap");
}

function validateFootprint(
  anchor: { readonly x: number; readonly y: number },
  footprint: readonly { readonly x: number; readonly y: number }[],
  bounds: CivilizationDefinitionPort["worldBounds"],
  label: string
): void {
  if (footprint.length === 0 || footprint.some((cell) => !Number.isSafeInteger(cell.x) || !Number.isSafeInteger(cell.y))) throw new Error(`Civilization ${label} footprint is invalid`);
  if ([...occupiedCells(anchor, footprint)].some((key) => {
    const coordinates = key.split(",").map(Number);
    const x = coordinates[0];
    const y = coordinates[1];
    if (x === undefined || y === undefined) return true;
    return x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY;
  })) throw new Error(`Civilization ${label} footprint is outside world bounds`);
}

function occupiedCells(
  anchor: { readonly x: number; readonly y: number },
  footprint: readonly { readonly x: number; readonly y: number }[]
): Set<string> {
  return new Set(footprint.map((cell) => `${anchor.x + cell.x},${anchor.y + cell.y}`));
}
