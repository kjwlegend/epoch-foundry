import type { CivilizationDefinitionPort } from "../../src";
import {
  Simulation,
  createSaveGameV8,
  validateCivilizationState,
  type SaveGameV8
} from "../../src";
import { CivilizationSimulation } from "../../src/systems/civilization-simulation";
import { TEST_SIMULATION_CONTENT } from "./test-simulation-content";

export const TEST_CIVILIZATION_DEFINITION: CivilizationDefinitionPort = {
  contentVersion: "test.simulation.1.0.0",
  rulesetVersion: "test.simulation.1.0.0",
  worldGenerationVersion: 4,
  scenarioId: "scenario.mvp.fireseed-frontier-100x100",
  scenarioVersion: 1,
  worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
  initialEraId: "era.fireseed",
  transition: {
    fromEraId: "era.fireseed",
    toEraId: "era.frontier",
    requiredTechnologyId: "technology.fireseed.basic-construction",
    requiredHeadquartersLevelId: "headquarters-level.fireseed-awakened",
    requiredSettlementStageId: "settlement-stage.outpost",
    sustainedSupplyTargetId: "supply-target.settlement.mvp-outpost-01",
    grantedCapabilityIds: ["capability.frontier.outpost-operations"],
    grantedObjectiveIds: ["objective.frontier.maintain-outpost"]
  },
  headquarters: {
    id: "headquarters.mvp.core-01",
    buildingId: "building.hub",
    position: { x: 0, y: 0 },
    footprint: [{ x: 0, y: 0 }],
    initialLevelId: "headquarters-level.fireseed-core",
    awakenedLevelId: "headquarters-level.fireseed-awakened",
    requiredTechnologyId: "technology.fireseed.basic-construction",
    project: {
      projectId: "construction-project.headquarters.fireseed-awakening",
      targetId: "supply-target.headquarters.mvp-core-01",
      cost: [{ itemId: "item.wood-plank", amount: 4 }],
      completionTicks: 60
    }
  },
  settlement: {
    id: "settlement.mvp.outpost-01",
    definitionId: "settlement.mvp.outpost-01",
    position: { x: 12, y: 8 },
    footprint: [{ x: 0, y: 0 }],
    dormantStageId: "settlement-stage.dormant",
    outpostStageId: "settlement-stage.outpost",
    project: {
      projectId: "construction-project.settlement.mvp-outpost-01",
      targetId: "supply-target.settlement.mvp-outpost-01",
      cost: [{ itemId: "item.wood-plank", amount: 6 }],
      completionTicks: 60
    },
    sustainedSupply: {
      targetId: "supply-target.settlement.mvp-outpost-01",
      itemId: "item.wood-plank",
      targetRatePerMinute: 18,
      measurementWindowTicks: 400,
      qualificationTicks: 200,
      graceTicks: 80
    }
  }
};

export const TEST_SCENARIO_INITIALIZATION = {
  scenarioId: TEST_CIVILIZATION_DEFINITION.scenarioId,
  source: "controlled-fixture" as const,
  completedTechnologyIds: ["technology.fireseed.basic-construction"] as const
};

export const TEST_HQ_PROJECT = TEST_CIVILIZATION_DEFINITION.headquarters.project;
export const TEST_OUTPOST_PROJECT = TEST_CIVILIZATION_DEFINITION.settlement.project;
export const TEST_HQ_TARGET = TEST_HQ_PROJECT.targetId;
export const TEST_OUTPOST_TARGET = TEST_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId;
export const TEST_PLANK = "item.wood-plank";

export function createCivilization(seed = 42): CivilizationSimulation {
  return new CivilizationSimulation(
    TEST_CIVILIZATION_DEFINITION,
    seed,
    TEST_SCENARIO_INITIALIZATION
  );
}

export function prepareOutpost(simulation: CivilizationSimulation): void {
  expectOk(simulation.authorizeConstruction(TEST_HQ_PROJECT.projectId, TEST_HQ_TARGET));
  expectOk(simulation.acceptTargetedDelivery(TEST_HQ_TARGET, TEST_PLANK, 4));
  simulation.tickSteps(60);
  expectOk(simulation.authorizeConstruction(TEST_OUTPOST_PROJECT.projectId, TEST_OUTPOST_TARGET));
  expectOk(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6));
  simulation.tickSteps(60);
}

export function prepareQualified(simulation: CivilizationSimulation): void {
  prepareOutpost(simulation);
  expectOk(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6));
  simulation.tickSteps(200);
}

export function createV8Save(simulation: CivilizationSimulation): SaveGameV8 {
  const state = validateCivilizationState(simulation.state(), TEST_CIVILIZATION_DEFINITION);
  const base = {
    ...new Simulation(state.seed, TEST_SIMULATION_CONTENT).toSave(),
    tick: simulation.tick
  };
  return createSaveGameV8(
    { state, base },
    TEST_CIVILIZATION_DEFINITION,
    TEST_SIMULATION_CONTENT
  );
}

function expectOk(result: { readonly ok: boolean }): void {
  if (!result.ok) throw new Error(`Fixture setup failed: ${JSON.stringify(result)}`);
}
