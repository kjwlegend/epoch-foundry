import type {
  BuildingState,
  ExtractorBuilding,
  SimulationContent
} from "../domain/simulation-model";
import type {
  CompiledSimulationContent
} from "../domain/simulation-content";
import {
  requireSimBuildingDefinition
} from "../domain/simulation-content";
import {
  resolveExtractorRuntimeSources
} from "../domain/extractor-source-resolution";
import {
  assertItemIdCapacity,
  planExtractorAdvance,
  type ExtractorAdvancePlan
} from "./extraction-system";

export interface PlannedExtractorStageEntry {
  readonly building: ExtractorBuilding;
  readonly advance: ExtractorAdvancePlan;
  readonly nextItemId: number;
}

export interface ExtractionStagePlan {
  readonly entries: readonly PlannedExtractorStageEntry[];
  readonly nextItemId: number;
}

export function planExtractionStage(
  orderedBuildings: readonly BuildingState[],
  seed: number,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  nextItemId: number,
  extractionSpeedMultiplierPermille = 1_000
): ExtractionStagePlan {
  const entries: PlannedExtractorStageEntry[] = [];
  let plannedNextItemId = nextItemId;
  for (const building of orderedBuildings) {
    if (building.kind !== "extractor") continue;
    const sources = resolveExtractorRuntimeSources(
      building,
      seed,
      content,
      compiledContent
    );
    const definition = requireSimBuildingDefinition(
      compiledContent,
      building.buildingId,
      "simulation-step.extractor"
    );
    const queueCapacity =
      definition.stats.outputQueueCapacity;
    if (queueCapacity === undefined) {
      throw new Error(
        `${building.buildingId} requires outputQueueCapacity`
      );
    }
    const advance = planExtractorAdvance(
      building,
      sources,
      queueCapacity,
      extractionSpeedMultiplierPermille
    );
    assertItemIdCapacity(
      plannedNextItemId,
      advance.producedAmount
    );
    entries.push({
      building,
      advance,
      nextItemId: plannedNextItemId
    });
    plannedNextItemId += advance.producedAmount;
  }
  return { entries, nextItemId: plannedNextItemId };
}
