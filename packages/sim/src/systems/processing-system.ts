import {
  ITEM_PROGRESS_MAX,
  type SimRecipeDefinition,
  type TunerBuilding
} from "../domain/simulation-model";
import type { CompiledSimRecipeDefinition } from "../domain/compiled-simulation-content";
import {
  bufferedTunerHasCompleteInput,
  completeBufferedTunerOutput,
  consumeBufferedTunerInput,
  type BufferedTunerBuilding
} from "../domain/buffered-processor-state";

export interface ProcessingResult {
  readonly started: boolean;
  readonly completed: boolean;
}

export function advanceBufferedTuner(
  tuner: BufferedTunerBuilding,
  selectedRecipe: CompiledSimRecipeDefinition | null,
  activeRecipe: CompiledSimRecipeDefinition | null
): ProcessingResult & { readonly recipe: CompiledSimRecipeDefinition | null } {
  if (tuner.outputQueue.length > 0) {
    return { started: false, completed: false, recipe: null };
  }

  let recipe = activeRecipe;
  let started = false;
  if (!recipe) {
    if (
      !selectedRecipe ||
      !bufferedTunerHasCompleteInput(tuner, selectedRecipe)
    ) {
      tuner.processingTicks = 0;
      return { started: false, completed: false, recipe: null };
    }
    recipe = selectedRecipe;
    tuner.activeRecipeId = recipe.id;
    tuner.activeInputItems = consumeBufferedTunerInput(tuner, recipe);
    tuner.processingTicks = 0;
    started = true;
  }

  tuner.processingTicks += 1;
  const progress = Math.floor(
    (tuner.processingTicks * ITEM_PROGRESS_MAX) / recipe.durationTicks
  );
  for (const item of tuner.activeInputItems) {
    item.progress = Math.min(ITEM_PROGRESS_MAX, progress);
  }
  if (tuner.processingTicks < recipe.durationTicks) {
    return { started, completed: false, recipe };
  }

  completeBufferedTunerOutput(tuner, recipe);
  return { started, completed: true, recipe };
}

export function advanceTuner(
  tuner: TunerBuilding,
  recipe: SimRecipeDefinition
): ProcessingResult {
  if (!tuner.item) {
    tuner.processingTicks = 0;
    return { started: false, completed: false };
  }
  if (tuner.item.itemId === recipe.outputItemId) {
    tuner.item.progress = ITEM_PROGRESS_MAX;
    return { started: false, completed: false };
  }

  const started = tuner.processingTicks === 0;
  tuner.processingTicks += 1;
  tuner.item.progress = Math.floor(
    (tuner.processingTicks * ITEM_PROGRESS_MAX) /
      recipe.durationTicks
  );
  if (tuner.processingTicks < recipe.durationTicks) {
    return { started, completed: false };
  }

  tuner.item = {
    ...tuner.item,
    itemId: recipe.outputItemId,
    progress: ITEM_PROGRESS_MAX
  };
  return { started, completed: true };
}
