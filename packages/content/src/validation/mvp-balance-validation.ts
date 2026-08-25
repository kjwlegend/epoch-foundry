import type {
  CivilizationDefinitionPort,
  SimulationContent
} from "@fluxloom/sim";
import {
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY as MVP_TECHNOLOGY
} from "../runtime/current-player-content";
import {
  MVP_HQ_PROJECT_ID,
  MVP_HQ_SUPPLY_ID,
  MVP_OUTPOST_PROJECT_ID,
  MVP_OUTPOST_SUPPLY_ID
} from "./mvp-identity-validation";
import { sameStringArray } from "./mvp-identity-validation";

const MVP_ITEMS = new Set([
  "item.wood",
  "item.wood-plank",
  "item.fireseed.fiber-grass",
  "item.fireseed.river-clay",
  "item.fireseed.flint",
  "item.fireseed.moss-gel",
  "item.fireseed.salt-crystal"
]);

const HEADQUARTERS_AWAKENING_COST = Object.freeze([
  Object.freeze({ itemId: "item.wood", amount: 1_000 }),
  Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 1_000 }),
  Object.freeze({ itemId: "item.fireseed.river-clay", amount: 1_000 }),
  Object.freeze({ itemId: "item.fireseed.flint", amount: 1_000 }),
  Object.freeze({ itemId: "item.fireseed.moss-gel", amount: 1_000 }),
  Object.freeze({ itemId: "item.fireseed.salt-crystal", amount: 1_000 })
]);

export function validateMvpBalance(
  definition: CivilizationDefinitionPort
): void {
  assertStacks(MVP_TECHNOLOGY.cost, "technology.fireseed.basic-construction.cost");
  if (
    MVP_TECHNOLOGY.cost.length !== 1 ||
    MVP_TECHNOLOGY.cost[0]?.itemId !== "item.wood" ||
    MVP_TECHNOLOGY.cost[0]?.amount !== 180
  ) {
    throw new Error(
      "technology.fireseed.basic-construction.cost must be exactly item.wood x180"
    );
  }

  const hqProject = definition.headquarters.project;
  assertProjectBalance(
    hqProject,
    MVP_HQ_PROJECT_ID,
    MVP_HQ_SUPPLY_ID,
    HEADQUARTERS_AWAKENING_COST
  );
  const outpostProject = definition.settlement.project;
  assertProjectBalance(
    outpostProject,
    MVP_OUTPOST_PROJECT_ID,
    MVP_OUTPOST_SUPPLY_ID,
    [{ itemId: "item.wood-plank", amount: 6 }]
  );

  const supply = definition.settlement.sustainedSupply;
  if (
    supply.targetId !== MVP_OUTPOST_SUPPLY_ID ||
    supply.itemId !== "item.wood-plank" ||
    supply.targetRatePerMinute !== 18 ||
    supply.measurementWindowTicks !== 400 ||
    supply.qualificationTicks !== 200 ||
    supply.graceTicks !== 80
  ) {
    throw new Error(
      `${MVP_OUTPOST_SUPPLY_ID} must map to 18/min, window 400, qualification 200 and grace 80`
    );
  }
}

export function validateMvpRecipe(
  simulationContent: SimulationContent
): void {
  const recipeId = "recipe.saw-wood-plank";
  const approvedProcessorId = "building.processor.material-converter";

  const recipeCandidates = simulationContent.recipes.filter(
    (candidate) => candidate.id === recipeId
  );
  if (recipeCandidates.length === 0) {
    throw new Error(`SimulationContent is missing ${recipeId}`);
  }
  if (recipeCandidates.length !== 1) {
    throw new Error(`SimulationContent must contain exactly one ${recipeId}`);
  }
  const recipe = recipeCandidates[0];
  if (!recipe) {
    throw new Error(`SimulationContent cannot resolve ${recipeId}`);
  }
  const processorDefinitions = simulationContent.buildings.filter(
    (building) => building.id === approvedProcessorId
  );
  if (processorDefinitions.length !== 1) {
    throw new Error(
      `SimulationContent must contain exactly one ${approvedProcessorId} processor`
    );
  }
  if (
    recipe.inputItemId !== "item.wood" ||
    recipe.outputItemId !== "item.wood-plank" ||
    recipe.durationTicks !== 40 ||
    !sameStringArray(recipe.processorBuildingIds, [approvedProcessorId])
  ) {
    throw new Error(
      `${recipeId} must map item.wood to item.wood-plank in 40 ticks with only ${approvedProcessorId}`
    );
  }
}

function assertProjectBalance(
  project: CivilizationDefinitionPort["headquarters"]["project"],
  projectId: string,
  targetId: string,
  cost: readonly { readonly itemId: string; readonly amount: number }[]
): void {
  if (
    project.projectId !== projectId ||
    project.targetId !== targetId ||
    !sameStacks(project.cost, cost) ||
    project.completionTicks !== 60
  ) {
    throw new Error(
      `${projectId} must target ${targetId}, use the accepted exact cost, and complete in 60 ticks`
    );
  }
  assertStacks(project.cost, `${projectId}.cost`);
}

function sameStacks(
  actual: readonly { readonly itemId: string; readonly amount: number }[],
  expected: readonly { readonly itemId: string; readonly amount: number }[]
): boolean {
  return actual.length === expected.length && actual.every(
    (stack, index) =>
      stack.itemId === expected[index]?.itemId &&
      stack.amount === expected[index]?.amount
  );
}

function assertStacks(
  stacks: readonly { readonly itemId: string; readonly amount: number }[],
  path: string
): void {
  if (stacks.length === 0) {
    throw new Error(`${path} must not be empty`);
  }
  for (const [index, stack] of stacks.entries()) {
    if (!MVP_ITEMS.has(stack.itemId)) {
      throw new Error(
        `${path}[${index}].itemId uses an out-of-scope item ${stack.itemId}`
      );
    }
    if (!Number.isSafeInteger(stack.amount) || stack.amount <= 0) {
      throw new Error(`${path}[${index}].amount must be positive`);
    }
  }
}
