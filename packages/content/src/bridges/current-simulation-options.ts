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
import { SIMULATION_CONTENT } from "../catalog";
import {
  AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/automation/technology-current-executable";
import {
  ELECTRIC_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/electric/technology-current-executable";
import {
  FIRESEED_CURRENT_SPEED_EFFECTS
} from "../eras/fireseed/technology-current-executable";
import {
  FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/frontier/technology-current-executable";
import {
  PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/planetary/technology-current-executable";
import {
  STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/starseed/technology-current-executable";
import {
  STEAM_INITIAL_SELECTED_TECHNOLOGY_ID
} from "../eras/steam/technology-current-executable";
import { MATERIAL_RESEARCH_OBJECTIVES } from "../objectives/material-research";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY
} from "../runtime/current-player-content";
import { CURRENT_PLAYER_SCENARIO } from "../scenarios/current-player-scenario";
import { TECHNOLOGY_RESEARCH_CATALOG } from "../technologies/technology-path-catalog";

/**
 * Current production Content projected into the public Sim schema. It is not
 * a second catalog and carries no browser-owned authority.
 */
export const CURRENT_PLAYER_SIMULATION_CONTENT = Object.freeze({
  ...SIMULATION_CONTENT,
  contentVersion: CURRENT_PLAYER_CIVILIZATION_DEFINITION.contentVersion,
  rulesetVersion: CURRENT_PLAYER_CIVILIZATION_DEFINITION.rulesetVersion
});

const HEADQUARTERS_INPUT_PORT_ID = resolveHeadquartersInputPortId(
  CURRENT_PLAYER_SIMULATION_CONTENT,
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.buildingId
);

const HEADQUARTERS_ACCEPTED_ITEM_IDS = Object.freeze(
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.project.cost.map(
    (stack) => stack.itemId
  )
);

const SETTLEMENT_ACCEPTED_ITEM_IDS = Object.freeze([
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.sustainedSupply.itemId
]);

export const CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION =
  Object.freeze({
    ...CURRENT_PLAYER_CIVILIZATION_DEFINITION,
    receiverBindings: Object.freeze([
      Object.freeze({
        receiverDefinitionId:
          CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.buildingId,
        anchor: CURRENT_PLAYER_SCENARIO.hub.position,
        inputPortId: HEADQUARTERS_INPUT_PORT_ID,
        targetId:
          CURRENT_PLAYER_CIVILIZATION_DEFINITION.headquarters.project.targetId,
        acceptedItemIds: HEADQUARTERS_ACCEPTED_ITEM_IDS
      }),
      Object.freeze({
        receiverDefinitionId: CURRENT_PLAYER_SCENARIO.outpost.settlementId,
        anchor: CURRENT_PLAYER_SCENARIO.outpost.anchor,
        inputPortId: CURRENT_PLAYER_SCENARIO.outpost.inputPortId,
        targetId:
          CURRENT_PLAYER_CIVILIZATION_DEFINITION.settlement.project.targetId,
        acceptedItemIds: SETTLEMENT_ACCEPTED_ITEM_IDS
      })
    ])
  } satisfies CivilizationLogisticsBridgeDefinitionPort);

const WOOD_RESEARCH_OBJECTIVES = MATERIAL_RESEARCH_OBJECTIVES.filter(
  (objective) =>
    objective.kind === "delivery.total" && objective.itemId === "item.wood"
);

if (WOOD_RESEARCH_OBJECTIVES.length !== 1 || !WOOD_RESEARCH_OBJECTIVES[0]) {
  throw new Error(
    "MVP bridge requires exactly one existing Content objective for item.wood"
  );
}

if (
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY.id !==
  CURRENT_PLAYER_CIVILIZATION_DEFINITION.transition.requiredTechnologyId
) {
  throw new Error(
    "MVP bridge technology authority does not match the civilization transition"
  );
}

export const CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING:
  ObjectiveTechnologyMappingPort = Object.freeze({
    mappings: Object.freeze([
      Object.freeze({
        objectiveId: WOOD_RESEARCH_OBJECTIVES[0].id,
        technologyId: CURRENT_PLAYER_TRANSITION_TECHNOLOGY.id
      })
    ])
  });

export const CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION:
  CivilizationLogisticsBridgeComposition =
    createCivilizationLogisticsBridgeComposition(
      CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
      [
        {
          receiverDefinitionId:
            CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
              .headquarters.buildingId,
          position: CURRENT_PLAYER_SCENARIO.hub.inputPortPosition
        },
        {
          receiverDefinitionId:
            CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
              .settlement.definitionId,
          position: CURRENT_PLAYER_SCENARIO.outpost.inputPortPosition
        }
      ]
    );

/** Canonical options consumed by the Sim public constructor and restore API. */
export const CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS:
  SimulationCivilizationBridgeOptions = Object.freeze({
    composition: CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
    objectiveTechnologyMapping: CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING
  });

/** Declarative catalog injection; Simulation creates and owns the controller. */
export const CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS:
  SimulationTechnologyOptions = Object.freeze({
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

validateObjectiveTechnologyMappingPort(
  CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING,
  CURRENT_PLAYER_SIMULATION_CONTENT,
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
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
