import {
  ITEM_PROGRESS_MAX,
  Simulation,
  compileSimulationContent,
  requireResourceExtractionProfile,
  requireSimBuildingDefinition,
  requireSimResourceNodeDefinition,
  type BuildingOperatingState,
  type BuildingState,
  type Direction,
  type GridPosition,
  type ItemId,
  type ResourceSourceBehaviorId,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "../src";
import {
  EXTRACTION_BENCHMARK_CONTENT,
  EXTRACTION_BENCHMARK_SEED
} from "./extraction-benchmark-content";
import {
  selectExtractionPlacements
} from "./extraction-benchmark-layout";
import {
  EXTRACTION_PLACEMENT_REQUESTS
} from "./extraction-benchmark-requests";
import {
  createFullReceiverBelt,
  createReceiverRuntime
} from "./extraction-benchmark-receiver-fixture";

export type InitialQueueState =
  | "empty"
  | "half"
  | "full"
  | "recovery";

export interface ExtractionBenchmarkFixture {
  readonly save: SaveGame;
  readonly recoveryPositionKeys: ReadonlySet<string>;
  readonly recoveryReceivers:
    readonly RecoveryReceiverFixture[];
  readonly expected: {
    readonly extractors: 10_000;
    readonly sourceBindings: 11_250;
    readonly additionalReceivers: 5_000;
    readonly totalBuildings: 15_000;
    readonly byBuilding: Readonly<Record<string, number>>;
    readonly byBehavior: Readonly<Record<string, number>>;
    readonly bySourceCount: Readonly<Record<string, number>>;
    readonly byInitialQueueState: Readonly<Record<string, number>>;
  };
}

export interface RecoveryReceiverFixture {
  readonly extractorPosition: GridPosition;
  readonly primaryPosition: GridPosition;
  readonly sinkPosition: GridPosition;
  readonly direction: Direction;
  readonly itemId: ItemId;
}

export function createExtractionBenchmarkFixture():
  ExtractionBenchmarkFixture {
  const content = EXTRACTION_BENCHMARK_CONTENT;
  const compiledContent = compileSimulationContent(content);
  const placements = selectExtractionPlacements(
    content,
    EXTRACTION_PLACEMENT_REQUESTS
  );
  const base = new Simulation(
    EXTRACTION_BENCHMARK_SEED,
    content
  ).toSave();
  const buildings: BuildingState[] = [];
  const buildingRuntime: SavedBuildingRuntimeState[] = [];
  const recoveryPositionKeys = new Set<string>();
  const recoveryReceivers: RecoveryReceiverFixture[] = [];
  const byBuilding: Record<string, number> = {};
  const byBehavior: Record<string, number> = {};
  const bySourceCount: Record<string, number> = {};
  const byInitialQueueState: Record<string, number> = {};
  let nextItemId = 1;

  placements.forEach((placement, extractorIndex) => {
    const definition = requireSimBuildingDefinition(
      compiledContent,
      placement.buildingId,
      "extraction-benchmark.fixture"
    );
    const capacity = definition.stats.outputQueueCapacity;
    if (!capacity) {
      throw new Error(
        `${placement.buildingId} requires an output queue capacity`
      );
    }
    const queueState = queueStateAt(extractorIndex);
    const queueLength = initialQueueLength(queueState, capacity);
    const firstSource = placement.sources[0];
    if (!firstSource) {
      throw new Error("Benchmark extractor has no source");
    }
    const resourceNode = requireSimResourceNodeDefinition(
      compiledContent,
      firstSource.resourceNodeId,
      "extraction-benchmark.fixture"
    );
    const outputQueue = Array.from(
      { length: queueLength },
      () => ({
        id: nextItemId++,
        itemId: resourceNode.outputItemId,
        progress: ITEM_PROGRESS_MAX
      })
    );
    const sourceStates = placement.sources.map(
      (source, sourceIndex) => {
        const profile = requireResourceExtractionProfile(
          compiledContent,
          source.resourceNodeId,
          placement.buildingId,
          "extraction-benchmark.fixture"
        );
        return {
          position: { ...source.position },
          cycleTicks:
            (extractorIndex * 17 + sourceIndex * 11) %
            profile.intervalTicks
        };
      }
    );
    buildings.push({
      buildingId: placement.buildingId,
      kind: "extractor",
      position: { ...placement.position },
      direction: placement.direction,
      sourceStates,
      outputQueue
    });
    buildingRuntime.push({
      position: { ...placement.position },
      blockedTicks: queueState === "recovery" ? 39 : 0,
      operatingState: initialOperatingState(
        queueState,
        resourceNode.behavior
      ),
      stateSinceTick: 0,
      lastRejection:
        queueLength === 0
          ? null
          : {
              reason:
                queueState === "recovery"
                  ? "target-full"
                  : "no-receiver",
              tick: 0,
              otherPosition:
                queueState === "recovery"
                  ? { ...placement.primaryReceiverPosition }
                  : null
            },
      outputTicks: []
    });
    if (queueState === "recovery") {
      recoveryPositionKeys.add(positionKey(placement.position));
      const primaryItemId = nextItemId++;
      const sinkItemId = nextItemId++;
      buildings.push(
        createFullReceiverBelt(
          placement.primaryReceiverPosition,
          placement.direction,
          primaryItemId,
          resourceNode.outputItemId
        ),
        createFullReceiverBelt(
          placement.sinkReceiverPosition,
          placement.direction,
          sinkItemId,
          resourceNode.outputItemId
        )
      );
      buildingRuntime.push(
        createReceiverRuntime(
          placement.primaryReceiverPosition,
          "ready-to-output",
          "target-full",
          placement.sinkReceiverPosition
        ),
        createReceiverRuntime(
          placement.sinkReceiverPosition,
          "disconnected-output",
          "no-receiver",
          null
        )
      );
      recoveryReceivers.push({
        extractorPosition: { ...placement.position },
        primaryPosition: {
          ...placement.primaryReceiverPosition
        },
        sinkPosition: { ...placement.sinkReceiverPosition },
        direction: placement.direction,
        itemId: resourceNode.outputItemId
      });
    }
    increment(byBuilding, placement.buildingId);
    increment(byBehavior, resourceNode.behavior);
    increment(bySourceCount, String(sourceStates.length));
    increment(byInitialQueueState, queueState);
  });

  return {
    save: {
      ...base,
      nextItemId,
      buildings,
      buildingRuntime
    },
    recoveryPositionKeys,
    recoveryReceivers,
    expected: {
      extractors: 10_000,
      sourceBindings: 11_250,
      additionalReceivers: 5_000,
      totalBuildings: 15_000,
      byBuilding,
      byBehavior,
      bySourceCount,
      byInitialQueueState
    }
  };
}

function queueStateAt(index: number): InitialQueueState {
  return (["empty", "half", "full", "recovery"] as const)[
    index % 4
  ] ?? "empty";
}

function initialQueueLength(
  state: InitialQueueState,
  capacity: number
): number {
  if (state === "empty") return 0;
  if (state === "half") return Math.max(1, Math.floor(capacity / 2));
  return capacity;
}

function initialOperatingState(
  queueState: InitialQueueState,
  behavior: ResourceSourceBehaviorId
): BuildingOperatingState {
  if (queueState === "recovery") return "ready-to-output";
  if (queueState !== "empty") return "disconnected-output";
  if (behavior === "source.renewing-batch") return "regrowing";
  if (behavior === "source.deep") return "deep-extracting";
  return "collecting";
}

function increment(record: Record<string, number>, key: string): void {
  record[key] = (record[key] ?? 0) + 1;
}

function positionKey(position: {
  readonly x: number;
  readonly y: number;
}): string {
  return `${position.x},${position.y}`;
}
