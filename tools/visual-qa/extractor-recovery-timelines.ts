import { createHash } from "node:crypto";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId,
  type BuildingOperatingState,
  type Direction,
  type DomainEventEnvelope,
  type GridPosition
} from "@fluxloom/sim";

const RECOVERY_SEED = 37;
const MAX_TRANSITION_TICKS = 2_000;

export interface ExtractorRecoveryFrame {
  readonly tick: number;
  readonly extractorState: BuildingOperatingState;
  readonly delivered: number;
  readonly serialized: string;
  readonly saveSha256: string;
}

export interface ExtractorRecoveryTimeline {
  readonly id: "disconnected" | "blocked";
  readonly extractorPosition: GridPosition;
  readonly action: string;
  readonly actionPlacements: readonly GridPosition[];
  readonly before: ExtractorRecoveryFrame;
  readonly after: ExtractorRecoveryFrame;
  readonly beforeEvents: readonly DomainEventEnvelope[];
  readonly recoveryEvents: readonly DomainEventEnvelope[];
}

export function createExtractorRecoveryTimelines():
  readonly ExtractorRecoveryTimeline[] {
  return [
    createDisconnectedRecovery(),
    createBlockedRecovery()
  ];
}

function createDisconnectedRecovery(): ExtractorRecoveryTimeline {
  const simulation = new Simulation(
    RECOVERY_SEED,
    SIMULATION_CONTENT
  );
  const extractorPosition = { x: -6, y: 0 };
  place(
    simulation,
    "building.extractor",
    extractorPosition,
    1
  );
  simulation.drainEvents();

  const beforeEvents = tickUntil(
    simulation,
    () =>
      stateAt(simulation, extractorPosition) ===
      "disconnected-output"
  );
  const before = frame(simulation, extractorPosition);
  const actionPlacements = [
    { x: -5, y: 0 },
    { x: -4, y: 0 },
    { x: -3, y: 0 },
    { x: -2, y: 0 },
    { x: -1, y: 0 }
  ] as const;
  for (const position of actionPlacements) {
    place(simulation, "building.belt", position, 1);
  }
  const placementEvents = simulation.drainEvents();
  const transitionEvents = tickUntil(
    simulation,
    () =>
      stateAt(simulation, extractorPosition) !==
        "disconnected-output" &&
      simulation.delivered > before.delivered
  );
  const after = frame(simulation, extractorPosition);

  return {
    id: "disconnected",
    extractorPosition,
    action: "connect-output-to-hub",
    actionPlacements,
    before,
    after,
    beforeEvents,
    recoveryEvents: [...placementEvents, ...transitionEvents]
  };
}

function createBlockedRecovery(): ExtractorRecoveryTimeline {
  const simulation = new Simulation(
    RECOVERY_SEED,
    SIMULATION_CONTENT
  );
  const extractorPosition = { x: -4, y: 2 };
  place(
    simulation,
    "building.extractor",
    extractorPosition,
    1
  );
  place(
    simulation,
    "building.belt",
    { x: -3, y: 2 },
    1
  );
  simulation.drainEvents();

  const beforeEvents = tickUntil(
    simulation,
    () =>
      stateAt(simulation, extractorPosition) ===
      "blocked-output"
  );
  const before = frame(simulation, extractorPosition);
  const actionPlacements = [
    { position: { x: -2, y: 2 }, direction: 0 },
    { position: { x: -2, y: 1 }, direction: 0 },
    { position: { x: -2, y: 0 }, direction: 1 },
    { position: { x: -1, y: 0 }, direction: 1 }
  ] as const;
  for (const placement of actionPlacements) {
    place(
      simulation,
      "building.belt",
      placement.position,
      placement.direction
    );
  }
  const placementEvents = simulation.drainEvents();
  const transitionEvents = tickUntil(
    simulation,
    () =>
      stateAt(simulation, extractorPosition) !==
        "blocked-output" &&
      simulation.delivered > before.delivered
  );
  const after = frame(simulation, extractorPosition);

  return {
    id: "blocked",
    extractorPosition,
    action: "extend-first-blocked-cell-to-hub",
    actionPlacements: actionPlacements.map(
      ({ position }) => position
    ),
    before,
    after,
    beforeEvents,
    recoveryEvents: [...placementEvents, ...transitionEvents]
  };
}

function tickUntil(
  simulation: Simulation,
  predicate: () => boolean
): readonly DomainEventEnvelope[] {
  const events: DomainEventEnvelope[] = [];
  for (
    let tick = 0;
    tick < MAX_TRANSITION_TICKS;
    tick += 1
  ) {
    simulation.tickSteps(1);
    events.push(...simulation.drainEvents());
    if (predicate()) return events;
  }
  throw new Error(
    `Extractor recovery did not converge after ${MAX_TRANSITION_TICKS} ticks`
  );
}

function frame(
  simulation: Simulation,
  position: GridPosition
): ExtractorRecoveryFrame {
  const serialized = simulation.serializeSave();
  return {
    tick: simulation.tick,
    extractorState: stateAt(simulation, position),
    delivered: simulation.delivered,
    serialized,
    saveSha256: createHash("sha256")
      .update(serialized)
      .digest("hex")
  };
}

function stateAt(
  simulation: Simulation,
  position: GridPosition
): BuildingOperatingState {
  const building = simulation.buildingSnapshot(position);
  if (!building) {
    throw new Error(
      `Recovery extractor missing at ${position.x},${position.y}`
    );
  }
  return building.diagnostic.state;
}

function place(
  simulation: Simulation,
  buildingId: BuildingDefinitionId,
  position: GridPosition,
  direction: Direction
): void {
  const result = simulation.placeBuilding(
    buildingId,
    position,
    direction
  );
  if (!result.ok) {
    throw new Error(
      `Cannot place ${buildingId} at ${position.x},${position.y}: ${result.reason}`
    );
  }
}
