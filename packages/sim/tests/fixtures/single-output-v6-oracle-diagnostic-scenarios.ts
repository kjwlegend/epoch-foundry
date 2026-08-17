import type {
  DomainEventEnvelope
} from "../../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./test-simulation-content";
import {
  projectSingleOutputCheckpoint
} from "./single-output-v6-oracle-projection";
import {
  EAST,
  belt,
  collectTicks,
  loadedSimulation,
  positionsAsProbes,
  processor,
  readyItem,
  withProcessorUnlocked
} from "./single-output-v6-oracle-scenario-support";

export function rejectionMatrixScenario() {
  const content = withProcessorUnlocked(TEST_SIMULATION_CONTENT);
  const simulation = loadedSimulation(
    content,
    [
      belt({ x: 10, y: 10 }, EAST, readyItem(401)),
      belt({ x: 20, y: 10 }, EAST, readyItem(402)),
      belt({ x: 21, y: 10 }, EAST, readyItem(403)),
      belt({ x: 30, y: 10 }, EAST, readyItem(404)),
      processor({ x: 31, y: 10 }, 0),
      belt(
        { x: 40, y: 10 },
        EAST,
        readyItem(405, TEST_PROCESSED_ITEM_ID)
      ),
      processor({ x: 41, y: 10 }, EAST)
    ],
    4_001
  );
  const probes = positionsAsProbes([
    { x: 10, y: 10 },
    { x: 20, y: 10 },
    { x: 21, y: 10 },
    { x: 30, y: 10 },
    { x: 31, y: 10 },
    { x: 40, y: 10 },
    { x: 41, y: 10 }
  ]);
  const before = projectSingleOutputCheckpoint(simulation, probes, []);
  const events: DomainEventEnvelope[] = [];
  collectTicks(simulation, 1, events);
  return {
    before,
    afterOneTick: projectSingleOutputCheckpoint(
      simulation,
      probes,
      events
    )
  };
}

export function blockedEdgeAndRemovalScenario() {
  const target = { x: 51, y: 10 };
  const simulation = loadedSimulation(
    TEST_SIMULATION_CONTENT,
    [
      belt({ x: 50, y: 10 }, EAST, readyItem(501)),
      belt(target, EAST, readyItem(502))
    ],
    5_001
  );
  const probes = positionsAsProbes([
    { x: 50, y: 10 },
    target
  ]);
  const eventsTo39: DomainEventEnvelope[] = [];
  collectTicks(simulation, 39, eventsTo39);
  const tick39 = projectSingleOutputCheckpoint(
    simulation,
    probes,
    eventsTo39
  );
  const tick40Events: DomainEventEnvelope[] = [];
  collectTicks(simulation, 1, tick40Events);
  const tick40 = projectSingleOutputCheckpoint(
    simulation,
    probes,
    tick40Events
  );
  const removed = simulation.removeBuilding(target);
  const removalEvents = [...simulation.drainEvents()];
  return {
    tick39,
    tick40,
    removal: {
      removed,
      checkpoint: projectSingleOutputCheckpoint(
        simulation,
        probes,
        removalEvents
      )
    }
  };
}

export function rotationRecoveryScenario() {
  const target = { x: 61, y: 10 };
  const simulation = loadedSimulation(
    withProcessorUnlocked(TEST_SIMULATION_CONTENT),
    [
      belt({ x: 60, y: 10 }, EAST, readyItem(601)),
      processor(target, 0)
    ],
    6_001
  );
  const probes = positionsAsProbes([
    { x: 60, y: 10 },
    target
  ]);
  const rejectionEvents: DomainEventEnvelope[] = [];
  collectTicks(simulation, 1, rejectionEvents);
  const rejected = projectSingleOutputCheckpoint(
    simulation,
    probes,
    rejectionEvents
  );
  const rotated = simulation.setDirection(target, EAST);
  const recoveryEvents = [...simulation.drainEvents()];
  collectTicks(simulation, 1, recoveryEvents);
  return {
    rejected,
    recovery: {
      rotated,
      checkpoint: projectSingleOutputCheckpoint(
        simulation,
        probes,
        recoveryEvents
      )
    }
  };
}
