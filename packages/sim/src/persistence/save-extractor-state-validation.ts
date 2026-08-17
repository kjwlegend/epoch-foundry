import { resolveExtractorSources } from "../domain/extractor-source-resolution";
import {
  ITEM_PROGRESS_MAX,
  type BuildingDefinitionId,
  type Direction,
  type ExtractorBuilding,
  type GridPosition,
  type SimulationContent
} from "../domain/simulation-model";
import {
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  positionKey,
  samePosition
} from "../world/world-query";
import {
  cloneAndValidateItem,
  requireArray,
  requireGridPosition,
  requireNonNegativeInteger,
  requirePositiveInteger
} from "./save-value-validation";

interface SavedExtractorValidationInput {
  readonly buildingId: BuildingDefinitionId;
  readonly definition: SimulationContent["buildings"][number];
  readonly position: GridPosition;
  readonly direction: Direction;
  readonly sourceStates: unknown;
  readonly outputQueue: unknown;
  readonly seed: number;
  readonly content: SimulationContent;
  readonly compiledContent: CompiledSimulationContent;
}

export function cloneAndValidateSavedExtractor(
  input: SavedExtractorValidationInput
): ExtractorBuilding {
  const extractor = {
    buildingId: input.buildingId,
    kind: "extractor" as const,
    position: { ...input.position },
    direction: input.direction,
    sourceStates: [],
    outputQueue: []
  };
  const resolvedSources = resolveExtractorSources(
    extractor,
    input.seed,
    input.content,
    input.compiledContent
  );
  const rawSourceStates = requireArray(
    input.sourceStates,
    `extractor ${input.buildingId} sourceStates`
  );
  if (rawSourceStates.length !== resolvedSources.length) {
    throw new Error(
      `Saved extractor ${input.buildingId} sourceStates do not match resolved coverage`
    );
  }

  const sourceStates = rawSourceStates.map((value, index) => {
    const path = `save.buildings[${positionKey(
      input.position
    )}].sourceStates[${index}]`;
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value)
    ) {
      throw new Error(`Invalid extractor source state at ${path}`);
    }
    const record = value as Record<string, unknown>;
    const position = requireGridPosition(
      record.position,
      `${path}.position`
    );
    const resolved = resolvedSources[index];
    if (
      !resolved ||
      !samePosition(position, resolved.position)
    ) {
      throw new Error(
        `Saved extractor ${input.buildingId} sourceStates must exactly match stable resolved coverage`
      );
    }
    const cycleTicks = requireNonNegativeInteger(
      record.cycleTicks,
      `${path}.cycleTicks`
    );
    if (cycleTicks >= resolved.profile.intervalTicks) {
      throw new Error(
        `Invalid extractor cycle for ${input.buildingId} at ${positionKey(
          position
        )}`
      );
    }
    return { position, cycleTicks };
  });

  const capacity = requirePositiveInteger(
    input.definition.stats.outputQueueCapacity,
    `extractor ${input.buildingId} output queue capacity`
  );
  const rawQueue = requireArray(
    input.outputQueue,
    `extractor ${input.buildingId} outputQueue`
  );
  if (rawQueue.length > capacity) {
    throw new Error(
      `Saved extractor ${input.buildingId} outputQueue exceeds capacity ${capacity}`
    );
  }
  const allowedItemIds = new Set(
    resolvedSources.map(
      (source) => source.resourceNode.outputItemId
    )
  );
  let previousItemId = 0;
  const outputQueue = rawQueue.map((value, index) => {
    const path = `save.buildings[${positionKey(
      input.position
    )}].outputQueue[${index}]`;
    const item = cloneAndValidateItem(
      value,
      input.content,
      path
    );
    if (!item) {
      throw new Error(`Invalid saved item at ${path}`);
    }
    if (item.progress !== ITEM_PROGRESS_MAX) {
      throw new Error(
        `Extractor queue item at ${path} must be complete`
      );
    }
    if (!allowedItemIds.has(item.itemId)) {
      throw new Error(
        `Saved extractor ${input.buildingId} queue item ${item.itemId} does not match a bound resource output`
      );
    }
    if (item.id <= previousItemId) {
      throw new Error(
        `Saved extractor ${input.buildingId} outputQueue must preserve increasing FIFO item IDs`
      );
    }
    previousItemId = item.id;
    return item;
  });

  return {
    ...extractor,
    sourceStates,
    outputQueue
  };
}
