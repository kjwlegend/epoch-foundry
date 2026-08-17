import type {
  CivilizationLogisticsBridgeDefinitionPort,
  CivilizationLogisticsBridgeComposition,
  ObjectiveTechnologyMappingPort,
  SimulationCivilizationBridgeOptions,
  SimulationTechnologyOptions,
  SimulationContent
} from "@fluxloom/sim";
import {
  createCivilizationLogisticsBridgeComposition,
  validateObjectiveTechnologyMappingPort
} from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_TECHNOLOGY
} from "./fireseed-frontier-mvp-content";
import { MVP_SCENARIO } from "./fireseed-frontier-mvp-scenario";
import { SIMULATION_CONTENT } from "../catalog";
import { MATERIAL_RESEARCH_OBJECTIVES } from "../objectives/material-research";
import { TECHNOLOGY_RESEARCH_CATALOG } from "../technologies/technology-path-catalog";
import { FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/frontier-current-executable-v1";
import { STEAM_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/steam-current-executable-v2";
import { ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/electric-current-executable-v1";
import { AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/automation-current-executable-v1";
import { PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/planetary-current-executable-v1";
import { STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID } from "../technologies/starseed-current-executable-v1";
import { FIRESEED_CURRENT_SPEED_EFFECTS } from "../technologies/fireseed-current-speed-effects-v1";

/**
 * The bounded MVP civilization composition binds the public material catalog
 * to the accepted Fireseed-to-Frontier scenario version. It is not a second
 * catalog and carries no browser-owned authority.
 */
export const MVP_SIMULATION_CONTENT = Object.freeze({
  ...SIMULATION_CONTENT,
  contentVersion: MVP_CIVILIZATION_DEFINITION.contentVersion,
  rulesetVersion: MVP_CIVILIZATION_DEFINITION.rulesetVersion
});

const HEADQUARTERS_INPUT_PORT_ID = resolveHeadquartersInputPortId(
  MVP_SIMULATION_CONTENT,
  MVP_CIVILIZATION_DEFINITION.headquarters.buildingId
);

const HEADQUARTERS_ACCEPTED_ITEM_IDS = Object.freeze(
  MVP_CIVILIZATION_DEFINITION.headquarters.project.cost.map(
    (stack) => stack.itemId
  )
);

const SETTLEMENT_ACCEPTED_ITEM_IDS = Object.freeze([
  MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.itemId
]);

/** The only Content-owned MVP logistics bridge definition. */
export const MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION = Object.freeze({
  ...MVP_CIVILIZATION_DEFINITION,
  receiverBindings: Object.freeze([
    Object.freeze({
      receiverDefinitionId:
        MVP_CIVILIZATION_DEFINITION.headquarters.buildingId,
      anchor: MVP_SCENARIO.hub.position,
      inputPortId: HEADQUARTERS_INPUT_PORT_ID,
      targetId: MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId,
      acceptedItemIds: HEADQUARTERS_ACCEPTED_ITEM_IDS
    }),
    Object.freeze({
      receiverDefinitionId: MVP_SCENARIO.outpost.settlementId,
      anchor: MVP_SCENARIO.outpost.anchor,
      inputPortId: MVP_SCENARIO.outpost.inputPortId,
      targetId: MVP_CIVILIZATION_DEFINITION.settlement.project.targetId,
      acceptedItemIds: SETTLEMENT_ACCEPTED_ITEM_IDS
    })
  ])
} satisfies CivilizationLogisticsBridgeDefinitionPort);

const WOOD_RESEARCH_OBJECTIVES = MATERIAL_RESEARCH_OBJECTIVES.filter(
  (objective) => objective.kind === "delivery.total" && objective.itemId === "item.wood"
);

if (WOOD_RESEARCH_OBJECTIVES.length !== 1 || !WOOD_RESEARCH_OBJECTIVES[0]) {
  throw new Error(
    "MVP bridge requires exactly one existing Content objective for item.wood"
  );
}

if (
  MVP_TECHNOLOGY.id !==
  MVP_CIVILIZATION_DEFINITION.transition.requiredTechnologyId
) {
  throw new Error(
    "MVP bridge technology authority does not match the civilization transition"
  );
}

/** The only Content-owned MVP objective-to-technology mapping. */
export const MVP_OBJECTIVE_TECHNOLOGY_MAPPING: ObjectiveTechnologyMappingPort =
  Object.freeze({
    mappings: Object.freeze([
      Object.freeze({
        objectiveId: WOOD_RESEARCH_OBJECTIVES[0].id,
        technologyId: MVP_TECHNOLOGY.id
      })
    ])
  });

/** The only MVP physical bridge composition; Sim owns its construction. */
export const MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION: CivilizationLogisticsBridgeComposition =
  createCivilizationLogisticsBridgeComposition(
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
    [
      {
        receiverDefinitionId:
          MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.headquarters.buildingId,
        position: MVP_SCENARIO.hub.inputPortPosition
      },
      {
        receiverDefinitionId:
          MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION.settlement.definitionId,
        position: MVP_SCENARIO.outpost.inputPortPosition
      }
    ]
  );

/** Canonical options consumed by the Sim root public constructor/restore API. */
export const MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS: SimulationCivilizationBridgeOptions =
  Object.freeze({
    composition: MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
    objectiveTechnologyMapping: MVP_OBJECTIVE_TECHNOLOGY_MAPPING
  });

/** Declarative catalog injection; Simulation creates and owns the controller. */
export const MVP_SIMULATION_TECHNOLOGY_OPTIONS: SimulationTechnologyOptions =
  Object.freeze({
    catalog: TECHNOLOGY_RESEARCH_CATALOG,
    rateEffects: FIRESEED_CURRENT_SPEED_EFFECTS,
    initialSelectedTechnologyIdByEra: Object.freeze({
      "era.frontier": FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID,
      "era.steam": STEAM_INITIAL_SELECTED_TECHNOLOGY_ID,
      "era.electric": ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID,
      "era.automation": AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID,
      "era.planetary": PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID,
      "era.starseed": STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID
    })
  });

// Validate the exported mapping against the existing Sim port once at module load,
// while keeping the Content definition and version authorities in their owners.
validateObjectiveTechnologyMappingPort(
  MVP_OBJECTIVE_TECHNOLOGY_MAPPING,
  MVP_SIMULATION_CONTENT,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
);

function resolveHeadquartersInputPortId(
  content: SimulationContent,
  receiverDefinitionId: string
): string {
  const receiver = content.buildings.find(
    (building) => building.id === receiverDefinitionId
  );
  if (!receiver) {
    throw new Error(
      `MVP bridge cannot resolve receiver ${receiverDefinitionId}`
    );
  }
  const inputPorts = receiver.ports.filter(
    (port) => port.kind === "input" && port.side === "all"
  );
  if (inputPorts.length !== 1 || !inputPorts[0]) {
    throw new Error(
      `MVP bridge requires exactly one receiver-scoped input.all port on ${receiverDefinitionId}`
    );
  }
  return inputPorts[0].id;
}
