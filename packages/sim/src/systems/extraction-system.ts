import {
  ITEM_PROGRESS_MAX,
  type ExtractorBuilding,
  type ExtractionSourceState,
  type GridPosition,
  type ItemId
} from "../domain/simulation-model";
import {
  advanceResourceSource
} from "../domain/resource-source-behaviors";
import type {
  ResolvedExtractorRuntimeSource
} from "../domain/extractor-source-resolution";
import { effectiveExtractionIntervalTicks } from "../domain/technology-rate-effects";

export interface ExtractedItem {
  readonly itemId: ItemId;
  readonly sourcePosition: GridPosition;
}

interface PlannedSourceAdvance {
  readonly state: ExtractionSourceState;
  readonly expectedCycleTicks: number;
  readonly nextCycleTicks: number;
  readonly producedAmount: number;
  readonly itemId: ItemId;
  readonly sourcePosition: GridPosition;
}

export interface ExtractorAdvancePlan {
  readonly expectedQueueLength: number;
  readonly sourceAdvances: readonly PlannedSourceAdvance[];
  readonly producedAmount: number;
}

export interface ExtractorAdvanceResult {
  readonly nextItemId: number;
  readonly extractedItems: readonly ExtractedItem[];
}

export function planExtractorAdvance(
  extractor: ExtractorBuilding,
  sources: readonly ResolvedExtractorRuntimeSource[],
  queueCapacity: number,
  extractionSpeedMultiplierPermille = 1_000
): ExtractorAdvancePlan {
  validateExtractorQueue(extractor, queueCapacity);
  const sourceAdvances: PlannedSourceAdvance[] = [];
  let plannedQueueLength = extractor.outputQueue.length;
  for (const source of sources) {
    const advanced = advanceResourceSource(
      source.state,
      source.resourceNode,
      source.profile,
      queueCapacity - plannedQueueLength,
      effectiveExtractionIntervalTicks(
        source.profile.intervalTicks,
        extractionSpeedMultiplierPermille
      )
    );
    plannedQueueLength += advanced.producedAmount;
    sourceAdvances.push({
      state: source.state,
      expectedCycleTicks: source.state.cycleTicks,
      nextCycleTicks: advanced.state.cycleTicks,
      producedAmount: advanced.producedAmount,
      itemId: source.resourceNode.outputItemId,
      sourcePosition: { ...source.position }
    });
  }
  return {
    expectedQueueLength: extractor.outputQueue.length,
    sourceAdvances,
    producedAmount:
      plannedQueueLength - extractor.outputQueue.length
  };
}

export function commitExtractorAdvance(
  extractor: ExtractorBuilding,
  plan: ExtractorAdvancePlan,
  nextItemId: number
): ExtractorAdvanceResult {
  assertItemIdCapacity(nextItemId, plan.producedAmount);
  if (extractor.outputQueue.length !== plan.expectedQueueLength) {
    throw new Error("Extractor output queue changed after planning");
  }

  const extractedItems: ExtractedItem[] = [];
  let currentItemId = nextItemId;
  for (const source of plan.sourceAdvances) {
    if (source.state.cycleTicks !== source.expectedCycleTicks) {
      throw new Error("Extractor source cycle changed after planning");
    }
    source.state.cycleTicks = source.nextCycleTicks;
    for (
      let batchIndex = 0;
      batchIndex < source.producedAmount;
      batchIndex += 1
    ) {
      extractor.outputQueue.push({
        id: currentItemId,
        itemId: source.itemId,
        progress: ITEM_PROGRESS_MAX
      });
      extractedItems.push({
        itemId: source.itemId,
        sourcePosition: { ...source.sourcePosition }
      });
      currentItemId += 1;
    }
  }
  return {
    nextItemId: currentItemId,
    extractedItems
  };
}

export function advanceExtractor(
  extractor: ExtractorBuilding,
  nextItemId: number,
  sources: readonly ResolvedExtractorRuntimeSource[],
  queueCapacity: number,
  extractionSpeedMultiplierPermille = 1_000
): ExtractorAdvanceResult {
  return commitExtractorAdvance(
    extractor,
    planExtractorAdvance(
      extractor,
      sources,
      queueCapacity,
      extractionSpeedMultiplierPermille
    ),
    nextItemId
  );
}

export function assertItemIdCapacity(
  nextItemId: number,
  producedAmount: number
): void {
  if (!Number.isSafeInteger(nextItemId) || nextItemId < 1) {
    throw new Error("nextItemId must be a positive safe integer");
  }
  if (
    !Number.isSafeInteger(producedAmount) ||
    producedAmount < 0 ||
    !Number.isSafeInteger(nextItemId + producedAmount)
  ) {
    throw new Error("Extractor item ID range is exhausted");
  }
}

function validateExtractorQueue(
  extractor: ExtractorBuilding,
  queueCapacity: number
): void {
  if (
    !Number.isSafeInteger(queueCapacity) ||
    queueCapacity < 1 ||
    extractor.outputQueue.length > queueCapacity
  ) {
    throw new Error("Extractor output queue capacity is invalid");
  }
}
