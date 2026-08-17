import {
  Simulation,
  type DomainEventEnvelope
} from "../../src";
import {
  TEST_SIMULATION_CONTENT
} from "./test-simulation-content";
import {
  projectSingleOutputCheckpoint
} from "./single-output-v6-oracle-projection";
import {
  BELT_ID,
  EAST,
  EXTRACTOR_ID,
  PROCESSOR_ID,
  collectTicks,
  place,
  positionsAsProbes,
  withProcessorUnlocked
} from "./single-output-v6-oracle-scenario-support";

export function standardLineScenario() {
  const content = withProcessorUnlocked(TEST_SIMULATION_CONTENT);
  const simulation = new Simulation(9_988, content);
  const setupResults = [
    place(simulation, EXTRACTOR_ID, { x: -6, y: 0 }, EAST),
    place(simulation, BELT_ID, { x: -5, y: 0 }, EAST),
    place(simulation, PROCESSOR_ID, { x: -4, y: 0 }, EAST),
    place(simulation, BELT_ID, { x: -3, y: 0 }, EAST),
    place(simulation, BELT_ID, { x: -2, y: 0 }, EAST),
    place(simulation, BELT_ID, { x: -1, y: 0 }, EAST)
  ];
  const probes = positionsAsProbes([
    { x: -6, y: 0 },
    { x: -5, y: 0 },
    { x: -4, y: 0 },
    { x: -3, y: 0 },
    { x: -2, y: 0 },
    { x: -1, y: 0 }
  ]);
  const checkpointEvents = [...simulation.drainEvents()];
  collectTicks(simulation, 777, checkpointEvents);
  const checkpoint777 = projectSingleOutputCheckpoint(
    simulation,
    probes,
    checkpointEvents
  );
  const restored = Simulation.fromSave(simulation.toSave(), content);
  const continuationEvents: DomainEventEnvelope[] = [];
  collectTicks(simulation, 2_000, continuationEvents);
  restored.tickSteps(2_000);
  const restoredContinuationMatches =
    restored.serializeSave() === simulation.serializeSave();

  return {
    setupResults,
    checkpoint777,
    continuation: {
      continuedTicks: 2_000,
      restoredContinuationMatches,
      final: projectSingleOutputCheckpoint(
        simulation,
        probes,
        continuationEvents
      )
    }
  };
}
