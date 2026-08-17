import {
  Simulation,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "../src";
import { EXTRACTION_BENCHMARK_CONTENT } from "./extraction-benchmark-content";
import type {
  ExtractionBenchmarkFixture,
  RecoveryReceiverFixture
} from "./extraction-benchmark-fixture";
import {
  countReleasedRecoveryExtractors,
  prepareRecoveryRelease
} from "./extraction-benchmark-recovery";

const EVENT_PROBE_RECOVERY_COUNT = 128;

export interface RecoveryEventProbe {
  readonly recoveryExtractors: number;
  readonly bufferedBlockedEvents: number;
  readonly blockedStatesAfterTick: number;
  readonly bufferedUnblockedEvents: number;
  readonly releasedStatesAfterTick: number;
  readonly passed: boolean;
  readonly note: string;
}

export function runRecoveryEventProbe(
  fixture: ExtractionBenchmarkFixture
): RecoveryEventProbe {
  const receivers = fixture.recoveryReceivers.slice(
    0,
    EVENT_PROBE_RECOVERY_COUNT
  );
  const allowedKeys = positionSet(
    receivers.flatMap((receiver) => [
      receiver.extractorPosition,
      receiver.primaryPosition,
      receiver.sinkPosition
    ])
  );
  const probeSave: SaveGame = {
    ...fixture.save,
    buildings: fixture.save.buildings.filter((building) =>
      allowedKeys.has(positionKey(building.position))
    ),
    buildingRuntime: fixture.save.buildingRuntime
      .filter((runtime) =>
        allowedKeys.has(positionKey(runtime.position))
      )
      .map((runtime) =>
        primeExtractorRuntime(runtime, receivers)
      )
  };
  let simulation = Simulation.fromSave(
    probeSave,
    EXTRACTION_BENCHMARK_CONTENT
  );
  simulation.tickSteps(1);
  const blockedEvents = countEvent(
    simulation.drainEvents(),
    "building.output-blocked"
  );
  const blockedStates = countOperatingState(
    simulation.toSave(),
    receivers,
    "blocked-output"
  );
  simulation = prepareRecoveryRelease(
    simulation,
    receivers
  ).simulation;
  simulation.tickSteps(1);
  const unblockedEvents = countEvent(
    simulation.drainEvents(),
    "building.output-unblocked"
  );
  const releasedStates =
    countReleasedRecoveryExtractors(simulation, receivers);
  const passed =
    blockedEvents === receivers.length &&
    blockedStates === receivers.length &&
    unblockedEvents === receivers.length &&
    releasedStates === receivers.length;
  return {
    recoveryExtractors: receivers.length,
    bufferedBlockedEvents: blockedEvents,
    blockedStatesAfterTick: blockedStates,
    bufferedUnblockedEvents: unblockedEvents,
    releasedStatesAfterTick: releasedStates,
    passed,
    note:
      "Exact event probe uses 128 extractors, below the deterministic 256-event tail capacity."
  };
}

function primeExtractorRuntime(
  runtime: SavedBuildingRuntimeState,
  receivers: readonly RecoveryReceiverFixture[]
): SavedBuildingRuntimeState {
  const receiver = receivers.find(
    (candidate) =>
      positionKey(candidate.extractorPosition) ===
      positionKey(runtime.position)
  );
  return receiver
    ? {
        ...runtime,
        blockedTicks: 39,
        operatingState: "ready-to-output",
        lastRejection: {
          reason: "target-full",
          tick: 0,
          otherPosition: { ...receiver.primaryPosition }
        }
      }
    : runtime;
}

function countOperatingState(
  save: SaveGame,
  receivers: readonly RecoveryReceiverFixture[],
  state: SavedBuildingRuntimeState["operatingState"]
): number {
  const keys = positionSet(
    receivers.map((receiver) => receiver.extractorPosition)
  );
  return save.buildingRuntime.filter(
    (runtime) =>
      keys.has(positionKey(runtime.position)) &&
      runtime.operatingState === state
  ).length;
}

function countEvent(
  events: ReturnType<Simulation["drainEvents"]>,
  type: string
): number {
  return events.filter(
    (envelope) => envelope.event.type === type
  ).length;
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
