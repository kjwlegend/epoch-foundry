import {
  validateCivilizationLogisticsBridgeDefinition,
  resolveBuildingSpatialLayout,
  type CivilizationLogisticsBridgeDefinitionPort,
  type SimulationContent
} from "@fluxloom/sim";
import {
  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO,
  type CurrentPlayerScenarioFixture as MvpScenarioFixture
} from "../scenarios/current-player-scenario";
import {
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  CURRENT_PLAYER_SIMULATION_CONTENT as MVP_SIMULATION_CONTENT
} from "../bridges/current-simulation-options";
import { validateMvpBalance, validateMvpRecipe } from "./mvp-balance-validation";
import { validateMvpClearance } from "./mvp-clearance-validation";
import { validateMvpIdentity } from "./mvp-identity-validation";
import { validateMvpReferences } from "./mvp-reference-validation";
import {
  validateMvpScenarioStructure,
  samePosition
} from "./mvp-scenario-validation";

/**
 * Content's single MVP bridge composition validator. Sim validates the
 * generic bridge contract first; Content then proves the scenario-owned
 * settlement endpoint and the existing MVP balance/clearance facts.
 */
export function validateMvpCivilizationLogisticsBridge(
  definition: CivilizationLogisticsBridgeDefinitionPort =
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  scenario: MvpScenarioFixture = MVP_SCENARIO,
  simulationContent: SimulationContent = MVP_SIMULATION_CONTENT
): CivilizationLogisticsBridgeDefinitionPort {
  validateCivilizationLogisticsBridgeDefinition(definition, simulationContent);

  const headquartersBinding = requireBinding(
    definition,
    definition.headquarters.buildingId
  );
  const settlementBinding = requireBinding(
    definition,
    definition.settlement.definitionId
  );
  validateApprovedMvpVersionProfile(definition, scenario, simulationContent);
  validateMvpSimulationContentIdentity(
    definition,
    headquartersBinding,
    settlementBinding,
    simulationContent,
    scenario
  );

  validateMvpIdentity(definition);
  validateMvpReferences(definition);
  validateMvpBalance(definition);
  validateMvpRecipe(simulationContent);
  const geometry = validateMvpScenarioStructure(definition, scenario);
  validateMvpClearance(scenario, geometry, simulationContent);

  const headquartersItemIds =
    definition.headquarters.project.cost.map((stack) => stack.itemId);
  assertBinding(
    headquartersBinding,
    {
      receiverDefinitionId: definition.headquarters.buildingId,
      anchor: scenario.hub.position,
      inputPortId: "input.all",
      targetId: definition.headquarters.project.targetId,
      acceptedItemIds: headquartersItemIds
    },
    "HQ"
  );

  if (settlementBinding.inputPortId !== scenario.outpost.inputPortId) {
    throw new Error(
      "civilization bridge settlement input port must reuse MVP_SCENARIO.outpost.inputPortId"
    );
  }
  const settlementItemId = requireSingleWoodPlank(
    [
      ...definition.settlement.project.cost.map((stack) => stack.itemId),
      definition.settlement.sustainedSupply.itemId
    ],
    "settlement project and sustained supply"
  );
  assertBinding(
    settlementBinding,
    {
      receiverDefinitionId: scenario.outpost.settlementId,
      anchor: scenario.outpost.anchor,
      inputPortId: scenario.outpost.inputPortId,
      targetId: definition.settlement.project.targetId,
      acceptedItemIds: [settlementItemId]
    },
    "settlement"
  );

  return definition;
}

function validateApprovedMvpVersionProfile(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  scenario: MvpScenarioFixture,
  simulationContent: SimulationContent
): void {
  if (
    definition.contentVersion !==
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.contentVersion ||
    simulationContent.contentVersion !== MVP_SIMULATION_CONTENT.contentVersion ||
    scenario.contentVersion !== MVP_SCENARIO.contentVersion ||
    definition.rulesetVersion !==
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.rulesetVersion ||
    simulationContent.rulesetVersion !== MVP_SIMULATION_CONTENT.rulesetVersion ||
    scenario.rulesetVersion !== MVP_SCENARIO.rulesetVersion ||
    definition.scenarioVersion !==
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.scenarioVersion ||
    scenario.version !== MVP_SCENARIO.version ||
    definition.worldGenerationVersion !==
      MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.worldGenerationVersion ||
    scenario.worldGenerationVersion !== MVP_SCENARIO.worldGenerationVersion
  ) {
    throw new Error(
      "civilization bridge version profile is not the approved MVP version profile"
    );
  }
}

function validateMvpSimulationContentIdentity(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  headquartersBinding: CivilizationLogisticsBridgeDefinitionPort["receiverBindings"][number],
  settlementBinding: CivilizationLogisticsBridgeDefinitionPort["receiverBindings"][number],
  simulationContent: SimulationContent,
  scenario: MvpScenarioFixture
): void {
  const headquartersCandidates = simulationContent.buildings.filter(
    (building) => building.id === definition.headquarters.buildingId
  );
  if (headquartersCandidates.length !== 1 || !headquartersCandidates[0]) {
    throw new Error("civilization bridge requires exactly one HQ receiver definition");
  }

  const headquarters = headquartersCandidates[0];
  const boundPorts = headquarters.ports.filter(
    (port) => port.id === headquartersBinding.inputPortId
  );
  if (boundPorts.length !== 1 || !boundPorts[0]) {
    throw new Error("civilization bridge requires exactly one bound HQ input port");
  }
  const boundPort = boundPorts[0];
  if (boundPort.kind !== "input" || boundPort.side !== "all") {
    throw new Error("civilization bridge HQ binding must be the input.all port");
  }
  const allInputPorts = headquarters.ports.filter(
    (port) => port.kind === "input" && port.side === "all"
  );
  if (allInputPorts.length !== 1 || allInputPorts[0] !== boundPort) {
    throw new Error("civilization bridge HQ receiver must have exactly one input.all port");
  }
  const hubLayout = resolveBuildingSpatialLayout(
    headquarters,
    definition.headquarters.position,
    0
  );
  if (!hubLayout.ok) {
    throw new Error("civilization bridge HQ definition resolves unsafe spatial layout");
  }
  const expectedHqCells = new Set(
    definition.headquarters.footprint.map(
      (offset) => `${definition.headquarters.position.x + offset.x},${definition.headquarters.position.y + offset.y}`
    )
  );
  const actualHqCells = new Set(
    hubLayout.layout.footprint.map((position) => `${position.x},${position.y}`)
  );
  if (
    expectedHqCells.size !== actualHqCells.size ||
    [...expectedHqCells].some((cell) => !actualHqCells.has(cell))
  ) {
    throw new Error("civilization bridge HQ footprint is not derived from building.hub");
  }
  const resolvedInput = hubLayout.layout.portTargets.find(
    (port) => port.portId === boundPort.id
  );
  if (
    !resolvedInput ||
    !samePosition(resolvedInput.position, scenario.hub.inputPortPosition) ||
    !actualHqCells.has(`${resolvedInput.position.x},${resolvedInput.position.y}`)
  ) {
    throw new Error("civilization bridge HQ input.all must be the aggregate 3x3 receiver surface");
  }

  const phaseItemIds = [
    ...definition.headquarters.project.cost.map((stack) => stack.itemId),
    ...definition.settlement.project.cost.map((stack) => stack.itemId),
    definition.settlement.sustainedSupply.itemId,
    ...headquartersBinding.acceptedItemIds,
    ...settlementBinding.acceptedItemIds
  ];
  for (const itemId of new Set(phaseItemIds)) {
    const occurrences = simulationContent.itemIds.filter(
      (candidate) => candidate === itemId
    ).length;
    if (occurrences !== 1) {
      throw new Error(
        `civilization bridge requires exactly one SimulationContent identity for ${itemId}`
      );
    }
  }
}

function requireBinding(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  receiverDefinitionId: string
): CivilizationLogisticsBridgeDefinitionPort["receiverBindings"][number] {
  const matches = definition.receiverBindings.filter(
    (binding) => binding.receiverDefinitionId === receiverDefinitionId
  );
  if (matches.length !== 1 || !matches[0]) {
    throw new Error(
      `civilization bridge requires one binding for ${receiverDefinitionId}`
    );
  }
  return matches[0];
}

function requireSingleWoodPlank(
  itemIds: readonly string[],
  label: string
): string {
  const itemId = itemIds[0];
  const uniqueItemIds = new Set(itemIds);
  if (uniqueItemIds.size !== 1 || itemId !== "item.wood-plank") {
    throw new Error(
      `civilization bridge ${label} must derive exactly singleton item.wood-plank`
    );
  }
  return itemId;
}

function assertBinding(
  actual: CivilizationLogisticsBridgeDefinitionPort["receiverBindings"][number],
  expected: {
    readonly receiverDefinitionId: string;
    readonly anchor: { readonly x: number; readonly y: number };
    readonly inputPortId: string;
    readonly targetId: string;
    readonly acceptedItemIds: readonly string[];
  },
  label: string
): void {
  if (actual.receiverDefinitionId !== expected.receiverDefinitionId) {
    throw new Error(`civilization bridge ${label} receiver drift`);
  }
  if (!samePosition(actual.anchor, expected.anchor)) {
    throw new Error(`civilization bridge ${label} anchor drift`);
  }
  if (actual.inputPortId !== expected.inputPortId) {
    throw new Error(`civilization bridge ${label} input port drift`);
  }
  if (actual.targetId !== expected.targetId) {
    throw new Error(`civilization bridge ${label} target drift`);
  }
  if (
    actual.acceptedItemIds.length !== expected.acceptedItemIds.length ||
    actual.acceptedItemIds.some(
      (itemId, index) => itemId !== expected.acceptedItemIds[index]
    )
  ) {
    throw new Error(`civilization bridge ${label} accepted item drift`);
  }
}
