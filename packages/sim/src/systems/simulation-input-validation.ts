import type {
  Direction,
  GridBounds,
  GridPosition,
  SimulationContent,
  TutorialAction
} from "../domain/simulation-model";
import {
  findSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";

const MAX_TICK_STEPS_PER_CALL = 1_000_000;

export function isValidGridPosition(
  position: GridPosition
): boolean {
  return (
    typeof position === "object" &&
    position !== null &&
    Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y)
  );
}

export function isDirection(direction: Direction): boolean {
  return (
    Number.isSafeInteger(direction) &&
    direction >= 0 &&
    direction <= 3
  );
}

export function validateGridBounds(bounds: GridBounds): void {
  if (
    !Number.isSafeInteger(bounds.minX) ||
    !Number.isSafeInteger(bounds.maxX) ||
    !Number.isSafeInteger(bounds.minY) ||
    !Number.isSafeInteger(bounds.maxY) ||
    bounds.minX > bounds.maxX ||
    bounds.minY > bounds.maxY
  ) {
    throw new Error("World snapshot bounds must be ordered integers");
  }
}

export function areSameGridBounds(
  first: GridBounds,
  second: GridBounds
): boolean {
  return (
    first.minX === second.minX &&
    first.maxX === second.maxX &&
    first.minY === second.minY &&
    first.maxY === second.maxY
  );
}

export function validateTutorialAction(
  action: TutorialAction,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent
): boolean {
  if (!action || typeof action !== "object") return false;
  if (action.type === "recipe.inspected") {
    return content.recipes.some(
      (recipe) => recipe.id === action.recipeId
    );
  }
  if (
    action.type === "building.selected" ||
    action.type === "building.inspected" ||
    action.type === "building.rotated" ||
    action.type === "belt.dragged"
  ) {
    return (
      findSimBuildingDefinition(
        compiledContent,
        action.buildingId
      ) !== null
    );
  }
  if (action.type === "panel.opened") {
    return (
      action.panelId === "build-catalog" ||
      action.panelId === "assets" ||
      action.panelId === "technology"
    );
  }
  return false;
}

export function validateTickBatch(
  count: number,
  currentTick: number
): void {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error("Tick count must be a non-negative integer");
  }
  if (count > MAX_TICK_STEPS_PER_CALL) {
    throw new Error(
      `Tick count exceeds the ${MAX_TICK_STEPS_PER_CALL} step batch limit`
    );
  }
  if (!Number.isSafeInteger(currentTick + count)) {
    throw new Error("Tick count exceeds the safe simulation range");
  }
}
