import type {
  SimulationContent,
  TutorialAction
} from "../domain/simulation-model";
import {
  findSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { isRecord } from "./save-value-validation";

export function validateTutorialAction(
  value: unknown,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): TutorialAction {
  if (!isRecord(value) || typeof value.type !== "string") {
    throw new Error("Invalid tutorial action");
  }
  if (
    value.type === "building.selected" ||
    value.type === "building.inspected"
  ) {
    if (typeof value.buildingId !== "string") {
      throw new Error("Invalid tutorial building action");
    }
    const building = findSimBuildingDefinition(
      compiledContent,
      value.buildingId as `building.${string}`
    );
    if (!building) {
      throw new Error(
        `Unknown tutorial building ${value.buildingId}`
      );
    }
    return {
      type: value.type,
      buildingId: building.id
    };
  }
  if (value.type === "recipe.inspected") {
    if (typeof value.recipeId !== "string") {
      throw new Error("Invalid tutorial recipe action");
    }
    const recipe = content.recipes.find(
      (candidate) => candidate.id === value.recipeId
    );
    if (!recipe) {
      throw new Error(
        `Unknown tutorial recipe ${value.recipeId}`
      );
    }
    return {
      type: value.type,
      recipeId: recipe.id
    };
  }
  throw new Error(`Unknown tutorial action ${value.type}`);
}
