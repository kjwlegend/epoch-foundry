import {
  DELIVERY_RATE_WINDOW_TICKS,
  ITEM_PROGRESS_MAX,
  REJECTION_DIAGNOSTIC_TICKS,
  TICKS_PER_SECOND,
  type BuildingDiagnostic,
  type BuildingOperatingState,
  type BuildingState,
  type SimulationContent
} from "../domain/simulation-model";
import {
  findProcessorRecipe,
  findProcessorRecipeById,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  resolveExtractorRuntimeSources
} from "../domain/extractor-source-resolution";
import { isBufferedTuner } from "../domain/buffered-processor-state";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import type { TechnologyRateModifiers } from "../domain/technology-model";
import {
  BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
  effectiveBeltProgressPerTick,
  effectiveExtractionIntervalTicks
} from "../domain/technology-rate-effects";

const BASE_RATE_MODIFIERS: TechnologyRateModifiers = Object.freeze({
  extractionSpeedMultiplierPermille:
    BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE,
  beltSpeedMultiplierPermille:
    BASE_TECHNOLOGY_RATE_MULTIPLIER_PERMILLE
});

export function buildingDiagnostic(
  building: BuildingState,
  runtime: BuildingRuntimeState,
  tick: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number,
  rateModifiers: TechnologyRateModifiers = BASE_RATE_MODIFIERS
): BuildingDiagnostic {
  const recipe =
    building.kind === "tuner"
      ? currentProcessorRecipe(building, compiledContent)
      : null;
  return {
    state: runtime.operatingState,
    reason: diagnosticReason(
      runtime.operatingState,
      runtime,
      tick
    ),
    stateSinceTick: runtime.stateSinceTick,
    stateDurationTicks: Math.max(
      0,
      tick - runtime.stateSinceTick
    ),
    blockedTicks: runtime.blockedTicks,
    lastRejection: activeRejection(runtime, tick),
    recipeId: recipe?.id ?? null,
    theoreticalRatePerMinute: theoreticalRate(
      building,
      content,
      compiledContent,
      seed,
      rateModifiers
    ),
    currentRatePerMinute: Math.round(
      (runtime.outputTicks.length *
        60 *
        TICKS_PER_SECOND) /
        DELIVERY_RATE_WINDOW_TICKS
    ),
    progressPermille: progressPermille(
      building,
      content,
      compiledContent,
      seed,
      rateModifiers
    ),
    remainingTicks: remainingTicks(
      building,
      content,
      compiledContent,
      seed,
      rateModifiers
    )
  };
}

function activeRejection(
  runtime: BuildingRuntimeState,
  tick: number
) {
  if (
    !runtime.lastRejection ||
    tick - runtime.lastRejection.tick >=
      REJECTION_DIAGNOSTIC_TICKS
  ) {
    return null;
  }
  return runtime.lastRejection;
}

function diagnosticReason(
  state: BuildingOperatingState,
  runtime: BuildingRuntimeState,
  tick: number
) {
  if (state === "disconnected-output") {
    return "no-receiver" as const;
  }
  if (state === "blocked-output") {
    return "target-full" as const;
  }
  if (state === "invalid-input") {
    return activeRejection(runtime, tick)?.reason ?? null;
  }
  return null;
}

function theoreticalRate(
  building: BuildingState,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number,
  rateModifiers: TechnologyRateModifiers
): number | null {
  if (building.kind === "extractor") {
    return resolveExtractorRuntimeSources(
      building,
      seed,
      content,
      compiledContent
    ).reduce(
      (total, source) =>
        total +
        (60 *
          TICKS_PER_SECOND *
          source.profile.outputAmount) /
          effectiveExtractionIntervalTicks(
            source.profile.intervalTicks,
            rateModifiers.extractionSpeedMultiplierPermille
          ),
      0
    );
  }
  if (building.kind === "tuner") {
    const recipe = currentProcessorRecipe(building, compiledContent);
    return recipe
      ? Math.round(
          ((60 * TICKS_PER_SECOND) / recipe.durationTicks) *
            recipe.output.reduce(
              (amount, stack) => amount + stack.amount,
              0
            )
        )
      : null;
  }
  if (
    building.kind === "splitter" ||
    building.kind === "splitter-four-phase"
  ) {
    return Math.round(
      (60 * TICKS_PER_SECOND) /
        Math.ceil(
          ITEM_PROGRESS_MAX /
            effectiveBeltProgressPerTick(
              content.beltProgressPerTick,
              rateModifiers.beltSpeedMultiplierPermille
            )
        )
    );
  }
  return null;
}

function progressPermille(
  building: BuildingState,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number,
  rateModifiers: TechnologyRateModifiers
): number {
  if (building.kind === "extractor") {
    if (building.outputQueue.length > 0) {
      return ITEM_PROGRESS_MAX;
    }
    return resolveExtractorRuntimeSources(
      building,
      seed,
      content,
      compiledContent
    ).reduce(
      (highest, source) =>
        Math.max(
          highest,
          Math.min(
            ITEM_PROGRESS_MAX,
            Math.floor(
              (source.state.cycleTicks * ITEM_PROGRESS_MAX) /
                effectiveExtractionIntervalTicks(
                  source.profile.intervalTicks,
                  rateModifiers.extractionSpeedMultiplierPermille
                )
            )
          )
        ),
      0
    );
  }
  if (building.kind === "splitter-four-phase") {
    return Math.max(
      building.inputLeftItem?.progress ?? 0,
      building.inputRightItem?.progress ?? 0
    );
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    if (building.outputQueue.length > 0) return ITEM_PROGRESS_MAX;
    const recipe = currentProcessorRecipe(building, compiledContent);
    return recipe && building.activeRecipeId
      ? Math.floor(
          (building.processingTicks * ITEM_PROGRESS_MAX) /
            recipe.durationTicks
        )
      : 0;
  }
  return building.item?.progress ?? 0;
}

function remainingTicks(
  building: BuildingState,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number,
  rateModifiers: TechnologyRateModifiers
): number {
  if (building.kind === "tuner") {
    const recipe = currentProcessorRecipe(building, compiledContent);
    if (isBufferedTuner(building)) {
      return recipe && building.activeRecipeId
        ? Math.max(0, recipe.durationTicks - building.processingTicks)
        : 0;
    }
    if (
      recipe &&
      building.item?.itemId === recipe.inputItemId
    ) {
      return Math.max(
        0,
        recipe.durationTicks - building.processingTicks
      );
    }
  }
  if (
    building.kind === "extractor" &&
    building.outputQueue.length === 0
  ) {
    return resolveExtractorRuntimeSources(
      building,
      seed,
      content,
      compiledContent
    ).reduce(
      (lowest, source) =>
        Math.min(
          lowest,
          Math.max(
            0,
            effectiveExtractionIntervalTicks(
              source.profile.intervalTicks,
              rateModifiers.extractionSpeedMultiplierPermille
            ) - source.state.cycleTicks
          )
        ),
      Number.POSITIVE_INFINITY
    );
  }
  if (
    (building.kind === "belt" ||
      building.kind === "splitter") && building.item
  ) {
    return Math.ceil(
      (ITEM_PROGRESS_MAX - building.item.progress) /
        effectiveBeltProgressPerTick(
          content.beltProgressPerTick,
          rateModifiers.beltSpeedMultiplierPermille
        )
    );
  }
  if (building.kind === "splitter-four-phase") {
    const remaining = [building.inputLeftItem, building.inputRightItem]
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .map((item) => Math.ceil(
        (ITEM_PROGRESS_MAX - item.progress) /
          effectiveBeltProgressPerTick(
            content.beltProgressPerTick,
            rateModifiers.beltSpeedMultiplierPermille
          )
      ));
    return remaining.length > 0 ? Math.min(...remaining) : 0;
  }
  return 0;
}

function currentProcessorRecipe(
  building: Extract<BuildingState, { readonly kind: "tuner" }>,
  compiledContent: CompiledSimulationContent
) {
  if (!isBufferedTuner(building)) {
    return findProcessorRecipe(compiledContent, building.buildingId);
  }
  const recipeId = building.activeRecipeId ?? building.selectedRecipeId;
  return recipeId
    ? findProcessorRecipeById(
        compiledContent,
        building.buildingId,
        recipeId
      )
    : null;
}
