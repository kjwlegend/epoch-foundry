import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "../src";
import { EXTRACTION_BENCHMARK_CONTENT } from "./extraction-benchmark-content";
import type {
  RecoveryReceiverFixture
} from "./extraction-benchmark-fixture";

export interface RecoveryPreparation {
  readonly simulation: Simulation;
  readonly blockedBefore: number;
}

export interface RecoveryReset {
  readonly simulation: Simulation;
  readonly emptyAfterReset: number;
}

export function prepareRecoveryRelease(
  simulation: Simulation,
  receivers: readonly RecoveryReceiverFixture[]
): RecoveryPreparation {
  const save = simulation.toSave();
  const primaryKeys = positionSet(
    receivers.map((receiver) => receiver.primaryPosition)
  );
  const sinkKeys = positionSet(
    receivers.map((receiver) => receiver.sinkPosition)
  );
  const extractorKeys = positionSet(
    receivers.map((receiver) => receiver.extractorPosition)
  );
  const runtimeByPosition = new Map(
    save.buildingRuntime.map((runtime) => [
      positionKey(runtime.position),
      runtime
    ])
  );
  const blockedBefore = receivers.filter((receiver) => {
    const runtime = runtimeByPosition.get(
      positionKey(receiver.extractorPosition)
    );
    return (
      runtime?.operatingState === "blocked-output" &&
      runtime.blockedTicks >= 40
    );
  }).length;

  const prepared: SaveGame = {
    ...save,
    buildings: save.buildings.map((building) => {
      const key = positionKey(building.position);
      if (primaryKeys.has(key)) {
        if (building.kind !== "belt" || !building.item) {
          throw new Error(
            `Recovery primary receiver ${key} is not full`
          );
        }
        return {
          ...building,
          item: {
            ...building.item,
            progress:
              ITEM_PROGRESS_MAX -
              EXTRACTION_BENCHMARK_CONTENT.beltProgressPerTick
          }
        };
      }
      if (sinkKeys.has(key)) {
        if (building.kind !== "belt") {
          throw new Error(
            `Recovery sink receiver ${key} is not a belt`
          );
        }
        return { ...building, item: null };
      }
      return building;
    }),
    buildingRuntime: save.buildingRuntime.map((runtime) => {
      const key = positionKey(runtime.position);
      if (!sinkKeys.has(key)) return runtime;
      return resetRuntime(runtime, save.tick);
    })
  };
  assertAllKeysExist(prepared, extractorKeys, primaryKeys, sinkKeys);
  return {
    simulation: Simulation.fromSave(
      prepared,
      EXTRACTION_BENCHMARK_CONTENT
    ),
    blockedBefore
  };
}

export function countReleasedRecoveryExtractors(
  simulation: Simulation,
  receivers: readonly RecoveryReceiverFixture[]
): number {
  const save = simulation.toSave();
  const buildingByPosition = new Map(
    save.buildings.map((building) => [
      positionKey(building.position),
      building
    ])
  );
  const runtimeByPosition = new Map(
    save.buildingRuntime.map((runtime) => [
      positionKey(runtime.position),
      runtime
    ])
  );
  return receivers.filter((receiver) => {
    const extractorRuntime = runtimeByPosition.get(
      positionKey(receiver.extractorPosition)
    );
    const primary = buildingByPosition.get(
      positionKey(receiver.primaryPosition)
    );
    const sink = buildingByPosition.get(
      positionKey(receiver.sinkPosition)
    );
    return (
      extractorRuntime?.operatingState !== "blocked-output" &&
      extractorRuntime?.blockedTicks === 0 &&
      primary?.kind === "belt" &&
      primary.item === null &&
      sink?.kind === "belt" &&
      sink.item !== null
    );
  }).length;
}

export function resetRecoveryCohort(
  simulation: Simulation,
  receivers: readonly RecoveryReceiverFixture[]
): RecoveryReset {
  const save = simulation.toSave();
  const extractorKeys = positionSet(
    receivers.map((receiver) => receiver.extractorPosition)
  );
  const receiverKeys = positionSet(
    receivers.flatMap((receiver) => [
      receiver.primaryPosition,
      receiver.sinkPosition
    ])
  );
  const allRecoveryKeys = new Set([
    ...extractorKeys,
    ...receiverKeys
  ]);
  const reset: SaveGame = {
    ...save,
    buildings: save.buildings.map((building) => {
      const key = positionKey(building.position);
      if (extractorKeys.has(key)) {
        if (building.kind !== "extractor") {
          throw new Error(
            `Recovery extractor ${key} changed runtime kind`
          );
        }
        return { ...building, outputQueue: [] };
      }
      if (receiverKeys.has(key)) {
        if (building.kind !== "belt") {
          throw new Error(
            `Recovery receiver ${key} changed runtime kind`
          );
        }
        return { ...building, item: null };
      }
      return building;
    }),
    buildingRuntime: save.buildingRuntime.map((runtime) =>
      allRecoveryKeys.has(positionKey(runtime.position))
        ? resetRuntime(runtime, save.tick)
        : runtime
    )
  };
  const restored = Simulation.fromSave(
    reset,
    EXTRACTION_BENCHMARK_CONTENT
  );
  return {
    simulation: restored,
    emptyAfterReset: countEmptyRecoveryCohorts(
      restored.toSave(),
      receivers
    )
  };
}

function countEmptyRecoveryCohorts(
  save: SaveGame,
  receivers: readonly RecoveryReceiverFixture[]
): number {
  const buildings = new Map(
    save.buildings.map((building) => [
      positionKey(building.position),
      building
    ])
  );
  return receivers.filter((receiver) => {
    const extractor = buildings.get(
      positionKey(receiver.extractorPosition)
    );
    const primary = buildings.get(
      positionKey(receiver.primaryPosition)
    );
    const sink = buildings.get(
      positionKey(receiver.sinkPosition)
    );
    return (
      extractor?.kind === "extractor" &&
      extractor.outputQueue.length === 0 &&
      primary?.kind === "belt" &&
      primary.item === null &&
      sink?.kind === "belt" &&
      sink.item === null
    );
  }).length;
}

function resetRuntime(
  runtime: SavedBuildingRuntimeState,
  tick: number
): SavedBuildingRuntimeState {
  return {
    ...runtime,
    blockedTicks: 0,
    operatingState: "ready",
    stateSinceTick: tick,
    lastRejection: null
  };
}

function assertAllKeysExist(
  save: SaveGame,
  ...sets: readonly ReadonlySet<string>[]
): void {
  const actual = positionSet(
    save.buildings.map((building) => building.position)
  );
  for (const set of sets) {
    for (const key of set) {
      if (!actual.has(key)) {
        throw new Error(`Missing recovery building at ${key}`);
      }
    }
  }
}

function positionSet(
  positions: readonly { readonly x: number; readonly y: number }[]
): Set<string> {
  return new Set(positions.map(positionKey));
}

function positionKey(position: {
  readonly x: number;
  readonly y: number;
}): string {
  return `${position.x},${position.y}`;
}
