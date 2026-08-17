import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationLogisticsBridgeDefinitionPort,
  CivilizationReceiverBindingDefinition
} from "../domain/civilization-logistics-bridge-contract";
import type { SimulationContent } from "../domain/simulation-model";
import { validateCivilizationDefinition } from "./civilization-definition-validation";

const BINDING_KEYS = [
  "acceptedItemIds",
  "anchor",
  "inputPortId",
  "receiverDefinitionId",
  "targetId"
] as const;

/**
 * Validates the exact MVP bridge shape. Settlement input-port existence is
 * Content/Scenario-owned and is intentionally shape-checked only in B; C
 * cross-validates it against scenario evidence.
 */
export function validateCivilizationLogisticsBridgeDefinition(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  content: SimulationContent
): CivilizationLogisticsBridgeDefinitionPort {
  validateCivilizationDefinition(definition);
  if (!Array.isArray(definition.receiverBindings)) {
    throw new Error("civilization bridge requires receiver bindings");
  }
  if (!content || !Array.isArray(content.buildings)) {
    throw new Error("civilization bridge requires simulation content references");
  }
  if (!Array.isArray(content.itemIds)) {
    throw new Error("civilization bridge requires simulation content items");
  }
  if (definition.contentVersion !== content.contentVersion) {
    throw new Error("civilization bridge content version drift");
  }
  if (definition.rulesetVersion !== content.rulesetVersion) {
    throw new Error("civilization bridge ruleset version drift");
  }

  const headquartersId: string = definition.headquarters.buildingId;
  const settlementId: string = definition.settlement.definitionId;
  if (headquartersId === settlementId || definition.receiverBindings.length !== 2) {
    throw new Error("civilization bridge requires exactly HQ and settlement bindings");
  }

  const headquartersBindings = definition.receiverBindings.filter(
    (binding) => binding.receiverDefinitionId === headquartersId
  );
  const settlementBindings = definition.receiverBindings.filter(
    (binding) => binding.receiverDefinitionId === settlementId
  );
  if (headquartersBindings.length !== 1 || settlementBindings.length !== 1) {
    throw new Error("civilization bridge has missing or extra receiver bindings");
  }

  const headquartersBinding = headquartersBindings[0];
  const settlementBinding = settlementBindings[0];
  if (!headquartersBinding || !settlementBinding) {
    throw new Error("civilization bridge receiver bindings are incomplete");
  }
  validateExpectedItemsExist(definition, content.itemIds);
  validateHeadquartersBinding(headquartersBinding, definition, content);
  validateSettlementBinding(settlementBinding, definition);
  return definition;
}

function validateExpectedItemsExist(
  definition: CivilizationDefinitionPort,
  itemIds: readonly string[]
): void {
  const availableItems = new Set(itemIds);
  const expectedItems = [
    ...definition.headquarters.project.cost.map((stack) => stack.itemId),
    ...definition.settlement.project.cost.map((stack) => stack.itemId),
    definition.settlement.sustainedSupply.itemId
  ];
  if (expectedItems.some((itemId) => !availableItems.has(itemId))) {
    throw new Error("civilization bridge phase item is missing from content");
  }
}

function validateHeadquartersBinding(
  binding: CivilizationReceiverBindingDefinition,
  definition: CivilizationDefinitionPort,
  content: SimulationContent
): void {
  validateBindingShape(binding);
  const headquarters = definition.headquarters;
  if (
    binding.receiverDefinitionId !== headquarters.buildingId ||
    !samePosition(binding.anchor, headquarters.position) ||
    binding.targetId !== headquarters.project.targetId
  ) {
    throw new Error("civilization bridge HQ endpoint does not match definition");
  }

  const building = content.buildings.find(
    (candidate) => candidate.id === headquarters.buildingId
  );
  if (!building) {
    throw new Error("civilization bridge HQ receiver definition is unknown");
  }
  const port = building.ports.find(
    (candidate) => candidate.id === binding.inputPortId
  );
  if (!port || port.kind !== "input") {
    throw new Error("civilization bridge HQ input port is unknown or not an input");
  }
  validateExactAcceptedItems(
    binding.acceptedItemIds,
    headquarters.project.cost.map((stack) => stack.itemId),
    "HQ"
  );
}

function validateSettlementBinding(
  binding: CivilizationReceiverBindingDefinition,
  definition: CivilizationDefinitionPort
): void {
  validateBindingShape(binding);
  const settlement = definition.settlement;
  if (
    binding.receiverDefinitionId !== settlement.definitionId ||
    !samePosition(binding.anchor, settlement.position) ||
    binding.targetId !== settlement.project.targetId
  ) {
    throw new Error("civilization bridge settlement endpoint does not match definition");
  }
  // Deliberately do not inspect SimulationContent buildings here. The
  // settlement input port is owned by Content/Scenario and is cross-validated
  // in C against scenario evidence, not an unrelated building port.
  validateExactAcceptedItems(
    binding.acceptedItemIds,
    [
      ...settlement.project.cost.map((stack) => stack.itemId),
      settlement.sustainedSupply.itemId
    ],
    "settlement"
  );
}

function validateBindingShape(binding: CivilizationReceiverBindingDefinition): void {
  if (!binding || typeof binding !== "object") {
    throw new Error("civilization bridge binding must be an object");
  }
  const keys = Object.keys(binding).sort();
  if (
    keys.length !== BINDING_KEYS.length ||
    keys.some((key, index) => key !== BINDING_KEYS[index])
  ) {
    throw new Error("civilization bridge binding has an unsupported field");
  }
  if (
    typeof binding.receiverDefinitionId !== "string" ||
    binding.receiverDefinitionId.length === 0 ||
    typeof binding.inputPortId !== "string" ||
    binding.inputPortId.length === 0 ||
    typeof binding.targetId !== "string" ||
    binding.targetId.length === 0
  ) {
    throw new Error("civilization bridge binding has an invalid reference");
  }
  if (
    !binding.anchor ||
    !Number.isSafeInteger(binding.anchor.x) ||
    !Number.isSafeInteger(binding.anchor.y)
  ) {
    throw new Error("civilization bridge binding has an invalid anchor");
  }
  if (
    !Array.isArray(binding.acceptedItemIds) ||
    binding.acceptedItemIds.length === 0 ||
    binding.acceptedItemIds.some(
      (itemId) => typeof itemId !== "string" || itemId.length === 0
    )
  ) {
    throw new Error("civilization bridge binding requires accepted items");
  }
  if (new Set(binding.acceptedItemIds).size !== binding.acceptedItemIds.length) {
    throw new Error("civilization bridge binding has duplicate accepted items");
  }
}

function validateExactAcceptedItems(
  actual: readonly string[],
  expected: readonly string[],
  label: string
): void {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  if (
    actualSet.size !== expectedSet.size ||
    actualSet.size !== actual.length ||
    [...expectedSet].some((itemId) => !actualSet.has(itemId))
  ) {
    throw new Error(`civilization bridge ${label} accepted items drift`);
  }
}

function samePosition(
  first: { readonly x: number; readonly y: number },
  second: { readonly x: number; readonly y: number }
): boolean {
  return first.x === second.x && first.y === second.y;
}
