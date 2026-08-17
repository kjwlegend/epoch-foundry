import {
  ITEM_PROGRESS_MAX,
  type ItemId,
  type ItemState,
  type RecipeId,
  type TunerBuilding
} from "./simulation-model";
import type { CompiledSimRecipeDefinition } from "./compiled-simulation-content";

export type BufferedTunerBuilding = TunerBuilding & {
  selectedRecipeId: RecipeId | null;
  activeRecipeId: RecipeId | null;
  inputBuffer: ItemState[];
  activeInputItems: ItemState[];
  outputQueue: ItemState[];
};

export function isBufferedTuner(
  building: TunerBuilding
): building is BufferedTunerBuilding {
  return (
    Object.hasOwn(building, "selectedRecipeId") &&
    Array.isArray(building.inputBuffer) &&
    Array.isArray(building.activeInputItems) &&
    Array.isArray(building.outputQueue)
  );
}

export function bufferedTunerAccepts(
  building: BufferedTunerBuilding,
  itemId: ItemId,
  recipe: CompiledSimRecipeDefinition | null
): boolean {
  if (!recipe || building.selectedRecipeId !== recipe.id) return false;
  const required = recipe.input.find((stack) => stack.itemId === itemId);
  if (!required) return false;
  return (
    building.inputBuffer.filter((item) => item.itemId === itemId).length <
    required.amount
  );
}

export function bufferedTunerHasCompleteInput(
  building: BufferedTunerBuilding,
  recipe: CompiledSimRecipeDefinition
): boolean {
  return recipe.input.every(
    (stack) =>
      building.inputBuffer.filter((item) => item.itemId === stack.itemId)
        .length >= stack.amount
  );
}

export function consumeBufferedTunerInput(
  building: BufferedTunerBuilding,
  recipe: CompiledSimRecipeDefinition
): ItemState[] {
  const consumed: ItemState[] = [];
  for (const stack of recipe.input) {
    let remaining = stack.amount;
    const kept: ItemState[] = [];
    for (const item of building.inputBuffer) {
      if (item.itemId === stack.itemId && remaining > 0) {
        consumed.push(item);
        remaining -= 1;
      } else {
        kept.push(item);
      }
    }
    if (remaining !== 0) {
      throw new Error(`Buffered processor lacks ${stack.itemId}`);
    }
    building.inputBuffer = kept;
  }
  return consumed;
}

export function completeBufferedTunerOutput(
  building: BufferedTunerBuilding,
  recipe: CompiledSimRecipeDefinition
): void {
  const identities = [...building.activeInputItems].sort(
    (first, second) => first.id - second.id
  );
  let identityIndex = 0;
  for (const stack of recipe.output) {
    for (let count = 0; count < stack.amount; count += 1) {
      const identity = identities[identityIndex];
      if (!identity) {
        throw new Error(`${recipe.id} exhausted deterministic item identities`);
      }
      identityIndex += 1;
      building.outputQueue.push({
        id: identity.id,
        itemId: stack.itemId,
        progress: ITEM_PROGRESS_MAX
      });
    }
  }
  building.activeInputItems = [];
  building.activeRecipeId = null;
  building.processingTicks = 0;
}
