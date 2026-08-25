import type {
  BuildingDefinitionId,
  ItemId,
  RecipeId,
  SimRecipeDefinition,
  SimulationContent
} from "./simulation-model";
import type { CompiledSimulationContent } from "./compiled-simulation-content";
import {
  validateBuildings,
  validateBuildingUnlocks,
  validateTutorialAction
} from "./building-content-validation";
import {
  requireItem,
  requireNonNegativeInteger,
  requirePositiveInteger,
  requireRegisteredBuilding,
  STABLE_ITEM_ID,
  STABLE_OBJECTIVE_ID,
  STABLE_UNLOCK_ID
} from "./content-validation-rules";
import {
  validateResourceDistribution,
  validateResourceNodes
} from "./resource-content-validation";
import type { CompiledSimRecipeDefinition } from "./compiled-simulation-content";

export function validateAndCompileSimulationContent(
  content: SimulationContent
): CompiledSimulationContent {
  if (!content.contentVersion || !content.rulesetVersion) {
    throw new Error(
      "Simulation content requires contentVersion and rulesetVersion"
    );
  }

  const itemIds = new Set<ItemId>();
  for (const [index, itemId] of content.itemIds.entries()) {
    if (!STABLE_ITEM_ID.test(itemId)) {
      throw new Error(
        `simulation.itemIds[${index}] has invalid ID ${itemId}`
      );
    }
    if (itemIds.has(itemId)) {
      throw new Error(
        `simulation.itemIds duplicates ${itemId}`
      );
    }
    itemIds.add(itemId);
  }
  if (itemIds.size === 0) {
    throw new Error("simulation.itemIds must not be empty");
  }
  requirePositiveInteger(
    content.beltProgressPerTick,
    "simulation.beltProgressPerTick"
  );

  const buildings = validateBuildings(content);
  const resourceNodes = validateResourceNodes(
    content,
    itemIds,
    buildings
  );
  validateResourceDistribution(content, resourceNodes.ids);
  const processorRecipeByBuildingId = new Map<
    BuildingDefinitionId,
    CompiledSimRecipeDefinition
  >();
  const processorRecipesByBuildingId = new Map<
    BuildingDefinitionId,
    CompiledSimRecipeDefinition[]
  >();
  const recipeById = new Map<RecipeId, CompiledSimRecipeDefinition>();
  for (const rawRecipe of content.recipes) {
    if (recipeById.has(rawRecipe.id)) {
      throw new Error(`simulation.recipes duplicates ${rawRecipe.id}`);
    }
    const recipe = normalizeRecipe(rawRecipe, itemIds);
    recipeById.set(recipe.id, recipe);
    requirePositiveInteger(
      recipe.durationTicks,
      `${recipe.id}.durationTicks`
    );
    if (recipe.processorBuildingIds.length === 0) {
      throw new Error(
        `${recipe.id}.processorBuildingIds must not be empty`
      );
    }
    const processorBuildingIds = new Set<BuildingDefinitionId>();
    for (const [index, buildingId] of
      recipe.processorBuildingIds.entries()) {
      const path = `${recipe.id}.processorBuildingIds[${index}]`;
      const building = requireRegisteredBuilding(
        buildings,
        buildingId,
        path
      );
      if (processorBuildingIds.has(buildingId)) {
        throw new Error(
          `${recipe.id}.processorBuildingIds duplicates ${buildingId}`
        );
      }
      processorBuildingIds.add(buildingId);
      if (
        building.runtimeKind !== "tuner" ||
        !building.placeable
      ) {
        throw new Error(`${path} is not a placeable processor`);
      }
      const recipes = processorRecipesByBuildingId.get(buildingId) ?? [];
      recipes.push(recipe);
      processorRecipesByBuildingId.set(buildingId, recipes);
      if (!processorRecipeByBuildingId.has(buildingId)) {
        processorRecipeByBuildingId.set(buildingId, recipe);
      }
    }
  }
  for (const building of buildings.values()) {
    if (
      building.placeable &&
      building.runtimeKind === "tuner" &&
      !processorRecipeByBuildingId.has(building.id)
    ) {
      throw new Error(
        `${building.id} has no processor recipe`
      );
    }
    if (building.runtimeKind === "tuner" && building.supportedRecipeIds) {
      const assignedIds = (processorRecipesByBuildingId.get(building.id) ?? [])
        .map(({ id }) => id);
      if (JSON.stringify(building.supportedRecipeIds) !== JSON.stringify(assignedIds)) {
        throw new Error(
          `${building.id}.supportedRecipeIds does not match assigned recipes`
        );
      }
    }
  }
  const objectiveIds = new Set<string>();
  for (const [index, objective] of content.objectives.entries()) {
    const path = `simulation.objectives[${index}]`;
    if (!STABLE_OBJECTIVE_ID.test(objective.id)) {
      throw new Error(`${path}.id has invalid ID ${objective.id}`);
    }
    if (objectiveIds.has(objective.id)) {
      throw new Error(
        `simulation.objectives duplicates ${objective.id}`
      );
    }
    objectiveIds.add(objective.id);
    requireItem(itemIds, objective.itemId, `${objective.id}.itemId`);
    if (objective.kind === "delivery.total") {
      requirePositiveInteger(
        objective.amount,
        `${objective.id}.amount`
      );
    } else {
      requirePositiveInteger(
        objective.perMinute,
        `${objective.id}.perMinute`
      );
      requirePositiveInteger(
        objective.durationTicks,
        `${objective.id}.durationTicks`
      );
      requireNonNegativeInteger(
        objective.graceTicks,
        `${objective.id}.graceTicks`
      );
    }
  }
  if (objectiveIds.size === 0) {
    throw new Error("simulation.objectives must not be empty");
  }
  const unlockIds = new Set<string>();
  for (const [index, unlock] of content.unlocks.entries()) {
    const path = `simulation.unlocks[${index}]`;
    if (!STABLE_UNLOCK_ID.test(unlock.id)) {
      throw new Error(`${path}.id has invalid ID ${unlock.id}`);
    }
    if (unlockIds.has(unlock.id)) {
      throw new Error(
        `simulation.unlocks duplicates ${unlock.id}`
      );
    }
    unlockIds.add(unlock.id);
    if (!objectiveIds.has(unlock.afterObjectiveId)) {
      throw new Error(
        `${path}.afterObjectiveId references unknown objective ${unlock.afterObjectiveId}`
      );
    }
  }
  validateBuildingUnlocks(content, buildings);
  for (const tutorial of content.tutorialSteps) {
    if (tutorial.completion.kind === "delivery.total") {
      requireItem(
        itemIds,
        tutorial.completion.itemId,
        `${tutorial.id}.completion.itemId`
      );
    } else if (
      tutorial.completion.kind === "building.count"
    ) {
      const building = requireRegisteredBuilding(
        buildings,
        tutorial.completion.buildingId,
        `${tutorial.id}.completion.buildingId`
      );
      if (!building.placeable) {
        throw new Error(
          `${tutorial.id}.completion.buildingId is not placeable`
        );
      }
      requirePositiveInteger(
        tutorial.completion.amount,
        `${tutorial.id}.completion.amount`
      );
    } else if (
      tutorial.completion.kind === "tutorial.fact"
    ) {
      validateTutorialAction(
        tutorial.completion.fact,
        tutorial.id,
        buildings,
        content.recipes
      );
    } else if (
      tutorial.completion.kind === "technology.completed" &&
      !/^technology\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(
        tutorial.completion.technologyId
      )
    ) {
      throw new Error(
        `${tutorial.id}.completion.technologyId is invalid`
      );
    }
  }

  return {
    buildingDefinitionById: buildings,
    processorRecipeByBuildingId,
    processorRecipesByBuildingId,
    recipeById,
    resourceNodeById: resourceNodes.definitionsById,
    extractionProfileByResourceNodeAndBuildingId:
      resourceNodes.extractionProfilesByKey
  };
}

function normalizeRecipe(
  recipe: SimRecipeDefinition,
  itemIds: ReadonlySet<ItemId>
): CompiledSimRecipeDefinition {
  const input = recipe.input ?? [
    { itemId: recipe.inputItemId, amount: 1 }
  ];
  const output = recipe.output ?? [
    { itemId: recipe.outputItemId, amount: 1 }
  ];
  if (input.length === 0 || output.length === 0) {
    throw new Error(`${recipe.id} requires non-empty input and output stacks`);
  }
  const validateStacks = (
    stacks: typeof input,
    side: "input" | "output"
  ) => {
    const seen = new Set<ItemId>();
    return stacks.map((stack, index) => {
      requireItem(itemIds, stack.itemId, `${recipe.id}.${side}[${index}].itemId`);
      requirePositiveInteger(stack.amount, `${recipe.id}.${side}[${index}].amount`);
      if (seen.has(stack.itemId)) {
        throw new Error(`${recipe.id}.${side} duplicates ${stack.itemId}`);
      }
      seen.add(stack.itemId);
      return Object.freeze({ itemId: stack.itemId, amount: stack.amount });
    });
  };
  const normalizedInput = validateStacks(input, "input");
  const normalizedOutput = validateStacks(output, "output");
  if (
    recipe.inputItemId !== normalizedInput[0]?.itemId ||
    recipe.outputItemId !== normalizedOutput[0]?.itemId
  ) {
    throw new Error(`${recipe.id} compatibility item IDs must match first stacks`);
  }
  const totalInput = normalizedInput.reduce((sum, stack) => sum + stack.amount, 0);
  const totalOutput = normalizedOutput.reduce((sum, stack) => sum + stack.amount, 0);
  if (totalOutput > totalInput) {
    throw new Error(`${recipe.id} cannot create more item identities than it consumes`);
  }
  return Object.freeze({
    ...recipe,
    input: Object.freeze(normalizedInput),
    output: Object.freeze(normalizedOutput),
    processorBuildingIds: Object.freeze([...recipe.processorBuildingIds])
  });
}
