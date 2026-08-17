import {
  DIRECTION_VECTORS,
  type DomainEventEnvelope
} from "../../src";
import {
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./test-spatial-building-content";
import {
  TEST_SIMULATION_CONTENT
} from "./test-simulation-content";
import {
  projectSingleOutputCheckpoint,
  type OutputEdgeProbe
} from "./single-output-v6-oracle-projection";
import {
  EAST,
  belt,
  collectTicks,
  loadedSimulation,
  positionsAsProbes,
  readyItem
} from "./single-output-v6-oracle-scenario-support";

export function directionalBeltTransfers() {
  return ([0, 1, 2, 3] as const).map((direction) => {
    const targetPosition = {
      x: 20 + direction * 10,
      y: 30
    };
    const vector = DIRECTION_VECTORS[direction];
    const sourcePosition = {
      x: targetPosition.x - vector.x,
      y: targetPosition.y - vector.y
    };
    const simulation = loadedSimulation(
      TEST_SIMULATION_CONTENT,
      [
        belt(sourcePosition, direction, readyItem(100 + direction)),
        belt(targetPosition, direction, null)
      ],
      1_000 + direction
    );
    const probes = positionsAsProbes([
      sourcePosition,
      targetPosition
    ]);
    const before = projectSingleOutputCheckpoint(
      simulation,
      probes,
      []
    );
    const events: DomainEventEnvelope[] = [];
    collectTicks(simulation, 1, events);
    return {
      direction,
      before,
      afterOneTick: projectSingleOutputCheckpoint(
        simulation,
        probes,
        events
      )
    };
  });
}

export function receiverCompetitionScenario() {
  const simulation = loadedSimulation(
    TEST_SIMULATION_CONTENT,
    [
      belt({ x: 20, y: 19 }, 2, readyItem(201)),
      belt({ x: 19, y: 20 }, 1, readyItem(202)),
      belt({ x: 20, y: 20 }, 1, null)
    ],
    2_001
  );
  const probes = positionsAsProbes([
    { x: 20, y: 19 },
    { x: 19, y: 20 },
    { x: 20, y: 20 }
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

export function sameTickReservationScenario() {
  const simulation = loadedSimulation(
    TEST_SIMULATION_CONTENT,
    [
      belt({ x: -2, y: 0 }, EAST, readyItem(301)),
      belt({ x: -1, y: 0 }, EAST, readyItem(302))
    ],
    3_001
  );
  const probes = positionsAsProbes([
    { x: -2, y: 0 },
    { x: -1, y: 0 }
  ]);
  const before = projectSingleOutputCheckpoint(simulation, probes, []);
  const firstTickEvents: DomainEventEnvelope[] = [];
  collectTicks(simulation, 1, firstTickEvents);
  const afterFirstTick = projectSingleOutputCheckpoint(
    simulation,
    probes,
    firstTickEvents
  );
  const secondTickEvents: DomainEventEnvelope[] = [];
  collectTicks(simulation, 1, secondTickEvents);
  return {
    before,
    afterFirstTick,
    afterSecondTick: projectSingleOutputCheckpoint(
      simulation,
      probes,
      secondTickEvents
    )
  };
}

export function multiCellReceiverScenario() {
  const simulation = loadedSimulation(
    TEST_SPATIAL_BUILDING_CONTENT,
    [
      belt({ x: 4, y: 6 }, EAST, readyItem(701)),
      {
        buildingId: SPATIAL_TWO_BY_TWO_ID,
        kind: "belt",
        position: { x: 5, y: 5 },
        direction: 0,
        item: null
      }
    ],
    7_001
  );
  const probes = [
    { id: "source", position: { x: 4, y: 6 } },
    { id: "receiver-anchor", position: { x: 5, y: 5 } },
    {
      id: "receiver-secondary-cell",
      position: { x: 5, y: 6 }
    }
  ] satisfies readonly OutputEdgeProbe[];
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
