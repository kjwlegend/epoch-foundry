import {
  type BuildingOperatingState,
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";
import type { M33F5TaskId } from "./m33-f5-fixture-model";
import {
  createFreshWorkshop,
  createWorkshopAfter,
  horizontal,
  placeRequired
} from "./m33-f5-simulation-operations";

export const T4_BASIC_ANCHOR = { x: 5, y: 0 } as const;
export const T6_SURFACE_ANCHOR = { x: 5, y: 0 } as const;
export const SURFACE_LINE_BELTS = horizontal(4, 2, 0);

export interface M33F5BuiltFixture {
  readonly id: M33F5TaskId;
  readonly simulation: Simulation;
  readonly artifactRole:
    | "executable-task-start"
    | "capability-gap-evidence";
}

export function buildM33F5TaskFixtures():
  readonly M33F5BuiltFixture[] {
  return [
    ready("m33-f5-t1-new-workshop", createFreshWorkshop()),
    ready("m33-f5-t2-forestry", buildT2()),
    ready("m33-f5-t3-surface-comparison", buildT3()),
    ready("m33-f5-t4-block-and-recover", buildT4()),
    {
      id: "m33-f5-t6-throughput",
      simulation: buildT6(),
      artifactRole: "capability-gap-evidence"
    }
  ];
}

function buildT2(): Simulation {
  const simulation = createWorkshopAfter("wood");
  for (const belt of horizontal(-4, -2, 0)) {
    placeRequired(simulation, "building.belt", belt, 1);
  }
  simulation.drainEvents();
  return simulation;
}

function buildT3(): Simulation {
  const simulation = createWorkshopAfter("iron");
  for (const belt of horizontal(3, 2, 0)) {
    placeRequired(simulation, "building.belt", belt, 3);
  }
  simulation.drainEvents();
  return simulation;
}

function buildT4(): Simulation {
  const simulation = createWorkshopAfter("iron");
  placeRequired(
    simulation,
    "building.extractor",
    T4_BASIC_ANCHOR,
    3
  );
  for (const belt of SURFACE_LINE_BELTS) {
    placeRequired(simulation, "building.belt", belt, 3);
  }
  simulation.tickSteps(400);
  assertCleanBasicLine(simulation);
  simulation.drainEvents();
  return simulation;
}

function buildT6(): Simulation {
  const simulation = createWorkshopAfter("iron");
  buildSurfaceLine(simulation);
  simulation.tickSteps(1_200);
  assertStableSurfaceLine(simulation, T6_SURFACE_ANCHOR);
  simulation.drainEvents();
  return simulation;
}

function buildSurfaceLine(simulation: Simulation): void {
  placeRequired(
    simulation,
    "building.extractor.surface-mine",
    T6_SURFACE_ANCHOR,
    3
  );
  for (const belt of SURFACE_LINE_BELTS) {
    placeRequired(simulation, "building.belt", belt, 3);
  }
}

function assertStableSurfaceLine(
  simulation: Simulation,
  anchor: GridPosition
): void {
  const building = simulation.buildingSnapshot(anchor);
  if (!building || building.kind !== "extractor") {
    throw new Error("Stable surface line is missing its extractor");
  }
  const invalidStates: readonly BuildingOperatingState[] = [
    "blocked-output",
    "disconnected-output",
    "invalid-input"
  ];
  if (
    building.sourceStates.length !== 2 ||
    building.outputQueue.length >= 3 ||
    invalidStates.includes(building.diagnostic.state)
  ) {
    throw new Error(
      "Surface line did not reach a valid non-full running state"
    );
  }
}

function assertCleanBasicLine(simulation: Simulation): void {
  const building = simulation.buildingSnapshot(T4_BASIC_ANCHOR);
  if (
    !building ||
    building.kind !== "extractor" ||
    building.buildingId !== "building.extractor" ||
    building.sourceStates.length !== 1 ||
    building.outputQueue.length >= 3 ||
    building.diagnostic.lastRejection !== null ||
    building.diagnostic.reason !== null ||
    building.diagnostic.theoreticalRatePerMinute !== 50
  ) {
    throw new Error(
      "T4 basic line did not reach a clean running state"
    );
  }
}

function ready(
  id: M33F5TaskId,
  simulation: Simulation
): M33F5BuiltFixture {
  return {
    id,
    simulation,
    artifactRole: "executable-task-start"
  };
}
