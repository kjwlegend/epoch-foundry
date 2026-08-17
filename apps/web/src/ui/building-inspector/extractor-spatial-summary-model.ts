import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT,
  type LocalizationKey
} from "@fluxloom/content";
import {
  resolveBuildingSpatialLayout,
  resourceAt,
  type BuildingOperatingState,
  type BuildingSnapshot,
  type Direction,
  type GridPosition,
  type ItemId,
  type ResourceNodeId,
  type ResourceSourceBehaviorId
} from "@fluxloom/sim";

export interface ExtractorSourceSummary {
  readonly position: GridPosition;
  readonly resourceNodeId: ResourceNodeId;
  readonly resourceNameKey: LocalizationKey;
  readonly outputItemId: ItemId;
  readonly behavior: ResourceSourceBehaviorId;
  readonly cycleTicks: number;
  readonly intervalTicks: number;
  readonly remainingTicks: number;
  readonly progressPermille: number;
  readonly outputAmount: number;
}

export interface ExtractorQueueSummary {
  readonly capacity: number;
  readonly itemIds: readonly ItemId[];
  readonly headItemId: ItemId | null;
  readonly isFull: boolean;
  readonly isBatchBlocked: boolean;
}

export interface ExtractorSpatialSummaryModel {
  readonly buildingNameKey: LocalizationKey;
  readonly operatingState: BuildingOperatingState;
  readonly anchor: GridPosition;
  readonly direction: Direction;
  readonly footprint: readonly GridPosition[];
  readonly footprintWidth: number;
  readonly footprintHeight: number;
  readonly outputTarget: GridPosition;
  readonly sources: readonly ExtractorSourceSummary[];
  readonly queue: ExtractorQueueSummary;
  readonly theoreticalRatePerMinute: number;
}

export function projectExtractorSpatialSummary(
  building: BuildingSnapshot,
  seed: number
): ExtractorSpatialSummaryModel | null {
  if (building.kind !== "extractor") return null;
  const definition = CONTENT_CATALOG.buildings.find(
    (candidate) => candidate.id === building.buildingId
  );
  if (!definition || definition.runtimeKind !== "extractor") {
    throw new Error(
      `Missing extractor definition ${building.buildingId}`
    );
  }
  const layout = resolveBuildingSpatialLayout(
    definition,
    building.position,
    building.direction
  );
  if (!layout.ok || !layout.layout.outputTarget) {
    throw new Error(
      `Invalid extractor spatial layout ${building.buildingId}`
    );
  }
  const capacity = definition.stats.outputQueueCapacity;
  if (capacity === undefined) {
    throw new Error(
      `Missing output queue capacity ${building.buildingId}`
    );
  }
  const footprintBounds = boundsOf(layout.layout.footprint);
  const itemIds = building.outputQueue.map(
    (item) => item.itemId
  );
  const sources = building.sourceStates.map((source) =>
    projectSource(
      source.position,
      source.cycleTicks,
      building.buildingId,
      seed
    )
  );
  const freeQueueSlots = capacity - itemIds.length;

  return {
    buildingNameKey: definition.nameKey,
    operatingState: building.diagnostic.state,
    anchor: { ...layout.layout.anchor },
    direction: building.direction,
    footprint: layout.layout.footprint.map(
      (position) => ({ ...position })
    ),
    footprintWidth:
      footprintBounds.maxX - footprintBounds.minX + 1,
    footprintHeight:
      footprintBounds.maxY - footprintBounds.minY + 1,
    outputTarget: { ...layout.layout.outputTarget },
    sources,
    queue: {
      capacity,
      itemIds,
      headItemId: itemIds[0] ?? null,
      isFull: itemIds.length >= capacity,
      isBatchBlocked: sources.some(
        (source) => source.outputAmount > freeQueueSlots
      )
    },
    theoreticalRatePerMinute:
      building.diagnostic.theoreticalRatePerMinute ?? 0
  };
}

function projectSource(
  position: GridPosition,
  cycleTicks: number,
  buildingId: BuildingSnapshot["buildingId"],
  seed: number
): ExtractorSourceSummary {
  const resourceNodeId = resourceAt(
    position,
    seed,
    SIMULATION_CONTENT
  );
  const resource = CONTENT_CATALOG.resourceNodes.find(
    (candidate) => candidate.id === resourceNodeId
  );
  const profile = resource?.extractionProfiles.find(
    (candidate) => candidate.buildingId === buildingId
  );
  if (!resource || !profile) {
    throw new Error(
      `Missing extraction profile at ${position.x},${position.y} for ${buildingId}`
    );
  }
  return {
    position: { ...position },
    resourceNodeId: resource.id,
    resourceNameKey: resource.nameKey,
    outputItemId: resource.outputItemId,
    behavior: resource.behavior,
    cycleTicks,
    intervalTicks: profile.intervalTicks,
    remainingTicks: Math.max(
      0,
      profile.intervalTicks - cycleTicks
    ),
    progressPermille: Math.floor(
      (cycleTicks * 1_000) / profile.intervalTicks
    ),
    outputAmount: profile.outputAmount
  };
}

function boundsOf(positions: readonly GridPosition[]) {
  const xs = positions.map((position) => position.x);
  const ys = positions.map((position) => position.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys)
  };
}
