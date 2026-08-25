import type {
  BuildingDefinitionId,
  SimBuildingDefinition,
  SimRecipeDefinition,
  SimulationContent
} from "./simulation-model";
import {
  requireBuildingId,
  STABLE_ITEM_ID,
  requirePositiveInteger,
  requireRegisteredBuilding
} from "./content-validation-rules";
import {
  validateBuildingBehaviorContract
} from "./building-behavior-contract";
import { validateBuildingSpatialContract } from "./building-spatial-contract";

export function validateBuildings(
  content: Pick<SimulationContent, "buildings">
): Map<BuildingDefinitionId, SimBuildingDefinition> {
  const buildings = new Map<
    BuildingDefinitionId,
    SimBuildingDefinition
  >();
  for (const [index, definition] of content.buildings.entries()) {
    const path = `simulation.buildings[${index}](${definition.id})`;
    requireBuildingId(definition.id, `${path}.id`);
    if (buildings.has(definition.id)) {
      throw new Error(
        `simulation.buildings duplicates ${definition.id}`
      );
    }
    validateBuildingBehaviorContract(definition, path);
    if (definition.runtimeKind === "passive") {
      if (
        definition.behavior !== "passive.infrastructure" &&
        (definition.directional !== false || definition.rotatable !== false)
      ) {
        throw new Error(
          `${path} passive building must be non-directional and non-rotatable`
        );
      }
      if (
        definition.behavior === "passive.presentation" &&
        typeof definition.lightingProfileId !== "string"
      ) {
        throw new Error(`${path} passive presentation carrier must name a lighting profile`);
      }
      if (
        definition.behavior === "passive.era-project" &&
        definition.lightingProfileId !== undefined
      ) {
        throw new Error(`${path} passive era project must not invent a lighting profile`);
      }
      if (
        definition.behavior === "passive.infrastructure" &&
        definition.lightingProfileId !== undefined
      ) {
        throw new Error(`${path} passive infrastructure must not invent a lighting profile`);
      }
    }
    if (definition.explorationRevealRadiusCells !== undefined) {
      requirePositiveInteger(
        definition.explorationRevealRadiusCells,
        `${path}.explorationRevealRadiusCells`
      );
    }
    if (typeof definition.placeable !== "boolean") {
      throw new Error(`${path}.placeable is invalid`);
    }
    const shouldBePlaceable = definition.runtimeKind !== "hub";
    if (definition.placeable !== shouldBePlaceable) {
      throw new Error(
        `${path}.placeable is inconsistent with runtimeKind ${definition.runtimeKind}`
      );
    }
    validateBuildingSpatialContract(definition, path);
    if (definition.buildCost) {
      if (!definition.placeable || definition.buildCost.length === 0) {
        throw new Error(`${path}.buildCost must be non-empty and placeable`);
      }
      const itemIds = new Set<string>();
      for (const [costIndex, stack] of definition.buildCost.entries()) {
        if (!STABLE_ITEM_ID.test(stack.itemId)) {
          throw new Error(`${path}.buildCost[${costIndex}].itemId is invalid`);
        }
        requirePositiveInteger(stack.amount, `${path}.buildCost[${costIndex}].amount`);
        if (itemIds.has(stack.itemId)) {
          throw new Error(`${path}.buildCost duplicates ${stack.itemId}`);
        }
        itemIds.add(stack.itemId);
      }
    }
    buildings.set(definition.id, definition);
  }
  if (buildings.size === 0) {
    throw new Error("simulation.buildings must not be empty");
  }
  return buildings;
}

export function validateBuildingUnlocks(
  content: SimulationContent,
  buildings: ReadonlyMap<
    BuildingDefinitionId,
    SimBuildingDefinition
  >
): void {
  const acquisitionPathByBuilding = new Map<
    BuildingDefinitionId,
    string
  >();
  const initialIds = new Set<string>();
  for (const [index, contentId] of
    content.initiallyUnlockedContentIds.entries()) {
    const path =
      `simulation.initiallyUnlockedContentIds[${index}]`;
    if (initialIds.has(contentId)) {
      throw new Error(
        `simulation.initiallyUnlockedContentIds duplicates ${contentId}`
      );
    }
    initialIds.add(contentId);
    if (!contentId.startsWith("building.")) continue;
    const building = requireRegisteredBuilding(
      buildings,
      contentId as BuildingDefinitionId,
      path
    );
    if (!building.placeable) {
      throw new Error(`${path} grants non-placeable ${contentId}`);
    }
    acquisitionPathByBuilding.set(building.id, path);
  }

  for (const [unlockIndex, unlock] of content.unlocks.entries()) {
    const grantedIds = new Set<string>();
    for (const [grantIndex, contentId] of
      unlock.grantedContentIds.entries()) {
      const path =
        `simulation.unlocks[${unlockIndex}].grantedContentIds[${grantIndex}]`;
      if (grantedIds.has(contentId)) {
        throw new Error(
          `${unlock.id}.grantedContentIds duplicates ${contentId}`
        );
      }
      grantedIds.add(contentId);
      if (!contentId.startsWith("building.")) continue;
      const building = requireRegisteredBuilding(
        buildings,
        contentId as BuildingDefinitionId,
        path
      );
      if (!building.placeable) {
        throw new Error(
          `${path} grants non-placeable ${contentId}`
        );
      }
      const existing =
        acquisitionPathByBuilding.get(building.id);
      if (existing) {
        throw new Error(
          `${building.id} has multiple acquisition paths: ${existing} and ${path}`
        );
      }
      acquisitionPathByBuilding.set(building.id, path);
    }
  }

  for (const building of buildings.values()) {
    if (
      building.placeable &&
      !building.unlockTechnologyId &&
      !building.unlockEraId &&
      !acquisitionPathByBuilding.has(building.id)
    ) {
      throw new Error(
        `${building.id} has no initial or unlock acquisition path`
      );
    }
  }
}

export function validateTutorialAction(
  action: unknown,
  tutorialId: string,
  buildings: ReadonlyMap<
    BuildingDefinitionId,
    SimBuildingDefinition
  >,
  recipes: readonly SimRecipeDefinition[]
): void {
  if (
    typeof action !== "object" ||
    action === null ||
    typeof (action as Record<string, unknown>).type !== "string"
  ) {
    throw new Error(
      `${tutorialId}.completion.fact is invalid`
    );
  }
  const value = action as Record<string, unknown>;
  const actionType = value.type as string;
  if (
    actionType === "building.selected" ||
    actionType === "building.inspected" ||
    actionType === "building.rotated" ||
    actionType === "belt.dragged"
  ) {
    if (typeof value.buildingId !== "string") {
      throw new Error(
        `${tutorialId}.completion.fact.buildingId is invalid`
      );
    }
    requireRegisteredBuilding(
      buildings,
      value.buildingId as BuildingDefinitionId,
      `${tutorialId}.completion.fact.buildingId`
    );
    return;
  }
  if (actionType === "panel.opened") {
    if (
      value.panelId !== "build-catalog" &&
      value.panelId !== "assets" &&
      value.panelId !== "technology"
    ) {
      throw new Error(
        `${tutorialId}.completion.fact.panelId is invalid`
      );
    }
    return;
  }
  if (actionType === "recipe.inspected") {
    if (
      typeof value.recipeId !== "string" ||
      !recipes.some((recipe) => recipe.id === value.recipeId)
    ) {
      throw new Error(
        `${tutorialId}.completion.fact references unknown recipe ${String(
          value.recipeId
        )}`
      );
    }
    return;
  }
  throw new Error(
    `${tutorialId}.completion.fact has unknown action ${actionType}`
  );
}
