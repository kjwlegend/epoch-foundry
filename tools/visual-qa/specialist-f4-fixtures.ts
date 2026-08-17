import { createHash } from "node:crypto";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId,
  type BuildingOperatingState,
  type Direction,
  type GridPosition,
  type SaveGame
} from "@fluxloom/sim";

export const F4_FORESTRY_ANCHOR = { x: -6, y: 0 } as const;
export const F4_SURFACE_ANCHOR = { x: 5, y: 0 } as const;
export const F4_DEEP_ANCHOR = { x: -13, y: 0 } as const;
export const F4_FORESTRY_SECONDARY = { x: -7, y: 1 } as const;
export const F4_SURFACE_WEST_SECONDARY = {
  x: 6,
  y: 0
} as const;

export interface SpecialistF4Fixture {
  readonly id: string;
  readonly serialized: string;
  readonly sha256: string;
  readonly seed: number;
  readonly tick: number;
  readonly buildingCount: number;
  readonly authority: Readonly<Record<string, unknown>>;
}

export interface SpecialistF4RecoveryFrames {
  readonly before: SpecialistF4Fixture;
  readonly after: SpecialistF4Fixture;
}

const F4_SEED = 9_988;
const MAX_TRANSITION_TICKS = 2_000;
const unlockedBaseSave = createUnlockedWorkshop().toSave();

export function createF4UnlockedFixture(): SpecialistF4Fixture {
  return fixture("unlocked-empty", freshUnlockedWorkshop(), {
    unlockedBuildingIds: specialistBuildingIds()
  });
}

export function createF4ForestryFixture(): SpecialistF4Fixture {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  return fixture("forestry-east", simulation, {
    anchor: F4_FORESTRY_ANCHOR,
    secondaryCell: F4_FORESTRY_SECONDARY,
    direction: 1,
    footprint: [
      { x: -7, y: 0 },
      { x: -6, y: 0 },
      { x: -7, y: 1 },
      { x: -6, y: 1 }
    ]
  });
}

export function createF4ForestryDirectionFixture(
  direction: Direction
): SpecialistF4Fixture {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    direction
  );
  simulation.tickSteps(30);
  const building = requiredExtractor(
    simulation,
    F4_FORESTRY_ANCHOR
  );
  return fixture(
    `forestry-${directionName(direction)}-active`,
    simulation,
    {
      anchor: F4_FORESTRY_ANCHOR,
      direction,
      state: stateAt(simulation, F4_FORESTRY_ANCHOR),
      sourcePositions: building.sourceStates.map(
        ({ position }) => position
      ),
      cycleTicks: building.sourceStates.map(
        ({ cycleTicks }) => cycleTicks
      ),
      outputTarget: outputTarget(F4_FORESTRY_ANCHOR, direction)
    }
  );
}

export function createF4DeepDirectionFixture(
  direction: Direction
): SpecialistF4Fixture {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.deep-mine",
    F4_DEEP_ANCHOR,
    direction
  );
  simulation.tickSteps(30);
  const building = requiredExtractor(simulation, F4_DEEP_ANCHOR);
  return fixture(
    `deep-${directionName(direction)}-active`,
    simulation,
    {
      anchor: F4_DEEP_ANCHOR,
      direction,
      state: stateAt(simulation, F4_DEEP_ANCHOR),
      sourcePositions: building.sourceStates.map(
        ({ position }) => position
      ),
      cycleTicks: building.sourceStates.map(
        ({ cycleTicks }) => cycleTicks
      ),
      outputTarget: outputTarget(F4_DEEP_ANCHOR, direction)
    }
  );
}

export function createF4ForestryActivityFixtures(): {
  readonly idle: SpecialistF4Fixture;
  readonly active: SpecialistF4Fixture;
  readonly ready: SpecialistF4Fixture;
} {
  const idleSimulation = freshUnlockedWorkshop();
  place(
    idleSimulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  const idle = fixture("forestry-idle-cycle-zero", idleSimulation, {
    anchor: F4_FORESTRY_ANCHOR,
    direction: 1,
    state: stateAt(idleSimulation, F4_FORESTRY_ANCHOR),
    cycleTicks: requiredExtractor(
      idleSimulation,
      F4_FORESTRY_ANCHOR
    ).sourceStates.map(({ cycleTicks }) => cycleTicks),
    queueLength: 0
  });

  const activeSimulation = freshUnlockedWorkshop();
  place(
    activeSimulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  activeSimulation.tickSteps(30);
  const active = fixture(
    "forestry-active-half-cycle",
    activeSimulation,
    {
      anchor: F4_FORESTRY_ANCHOR,
      direction: 1,
      state: stateAt(activeSimulation, F4_FORESTRY_ANCHOR),
      cycleTicks: requiredExtractor(
        activeSimulation,
        F4_FORESTRY_ANCHOR
      ).sourceStates.map(({ cycleTicks }) => cycleTicks),
      queueLength: 0
    }
  );

  const readySimulation = freshUnlockedWorkshop();
  place(
    readySimulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  place(readySimulation, "building.belt", { x: -5, y: 0 }, 1);
  tickUntil(
    readySimulation,
    () =>
      stateAt(readySimulation, F4_FORESTRY_ANCHOR) ===
      "ready-to-output"
  );
  const readyBuilding = requiredExtractor(
    readySimulation,
    F4_FORESTRY_ANCHOR
  );
  const ready = fixture(
    "forestry-ready-to-output",
    readySimulation,
    {
      anchor: F4_FORESTRY_ANCHOR,
      direction: 1,
      state: stateAt(readySimulation, F4_FORESTRY_ANCHOR),
      cycleTicks: readyBuilding.sourceStates.map(
        ({ cycleTicks }) => cycleTicks
      ),
      queueLength: readyBuilding.outputQueue.length,
      outputTarget: { x: -5, y: 0 }
    }
  );

  return { idle, active, ready };
}

export function createF4SurfaceDirectionFixture(
  direction: Direction
): SpecialistF4Fixture {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.surface-mine",
    F4_SURFACE_ANCHOR,
    direction
  );
  simulation.tickSteps(1);
  const building = requiredExtractor(
    simulation,
    F4_SURFACE_ANCHOR
  );
  return fixture(
    `surface-${directionName(direction)}`,
    simulation,
    {
      anchor: F4_SURFACE_ANCHOR,
      direction,
      sourcePositions: building.sourceStates.map(
        ({ position }) => position
      ),
      outputTarget: outputTarget(F4_SURFACE_ANCHOR, direction)
    }
  );
}

export function createF4OverviewFixture(): SpecialistF4Fixture {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  place(
    simulation,
    "building.extractor.surface-mine",
    F4_SURFACE_ANCHOR,
    3
  );
  place(
    simulation,
    "building.extractor.deep-mine",
    F4_DEEP_ANCHOR,
    1
  );
  for (const position of horizontal(-5, -1, 0)) {
    place(simulation, "building.belt", position, 1);
  }
  for (const position of horizontal(4, 1, 0)) {
    place(simulation, "building.belt", position, 3);
  }
  simulation.tickSteps(180);
  return fixture("specialist-overview", simulation, {
    specialistBuildingIds: specialistBuildingIds().slice(1),
    anchors: {
      forestry: F4_FORESTRY_ANCHOR,
      surfaceMine: F4_SURFACE_ANCHOR,
      deepMine: F4_DEEP_ANCHOR
    },
    connectedOutputs: ["forestry", "surface-mine"],
    disconnectedOutputs: ["deep-mine"]
  });
}

export function createF4ForestryRecoveryFrames():
  SpecialistF4RecoveryFrames {
  const simulation = freshUnlockedWorkshop();
  place(
    simulation,
    "building.extractor.forestry",
    F4_FORESTRY_ANCHOR,
    1
  );
  place(simulation, "building.belt", { x: -5, y: 0 }, 1);
  simulation.drainEvents();
  tickUntil(
    simulation,
    () =>
      stateAt(simulation, F4_FORESTRY_ANCHOR) ===
      "blocked-output"
  );
  const before = fixture("forestry-blocked-before", simulation, {
    anchor: F4_FORESTRY_ANCHOR,
    secondaryCell: F4_FORESTRY_SECONDARY,
    state: stateAt(simulation, F4_FORESTRY_ANCHOR),
    queueLength: requiredExtractor(
      simulation,
      F4_FORESTRY_ANCHOR
    ).outputQueue.length,
    recoveryAction: "extend-output-to-hub"
  });
  const deliveredBefore = simulation.delivered;
  for (const position of horizontal(-4, -1, 0)) {
    place(simulation, "building.belt", position, 1);
  }
  simulation.drainEvents();
  tickUntil(
    simulation,
    () =>
      stateAt(simulation, F4_FORESTRY_ANCHOR) !==
        "blocked-output" &&
      simulation.delivered > deliveredBefore
  );
  const after = fixture("forestry-blocked-after", simulation, {
    anchor: F4_FORESTRY_ANCHOR,
    secondaryCell: F4_FORESTRY_SECONDARY,
    state: stateAt(simulation, F4_FORESTRY_ANCHOR),
    queueLength: requiredExtractor(
      simulation,
      F4_FORESTRY_ANCHOR
    ).outputQueue.length,
    deliveredBefore,
    deliveredAfter: simulation.delivered
  });
  return { before, after };
}

function createUnlockedWorkshop(): Simulation {
  const simulation = new Simulation(F4_SEED, SIMULATION_CONTENT);
  const researchLines = [
    {
      objectiveId: "objective.research.wood",
      source: F4_FORESTRY_ANCHOR,
      direction: 1 as Direction,
      belts: horizontal(-5, -1, 0)
    },
    {
      objectiveId: "objective.research.iron",
      source: { x: 6, y: 0 },
      direction: 3 as Direction,
      belts: horizontal(5, 1, 0)
    },
    {
      objectiveId: "objective.research.copper",
      source: { x: 0, y: -9 },
      direction: 2 as Direction,
      belts: vertical(-8, -1, 0)
    },
    {
      objectiveId: "objective.research.coal",
      source: { x: 0, y: 9 },
      direction: 0 as Direction,
      belts: vertical(8, 1, 0)
    },
    {
      objectiveId: "objective.research.gold",
      source: { x: 13, y: 0 },
      direction: 3 as Direction,
      belts: horizontal(12, 1, 0)
    }
  ] as const;

  for (const line of researchLines) {
    place(
      simulation,
      "building.extractor",
      line.source,
      line.direction
    );
    for (const belt of line.belts) {
      place(simulation, "building.belt", belt, line.direction);
    }
    tickUntil(
      simulation,
      () =>
        simulation
          .snapshot()
          .progression.completedObjectiveIds.includes(
            line.objectiveId
          ),
      10_000
    );
    remove(simulation, line.source);
    for (const belt of line.belts) remove(simulation, belt);
  }

  simulation.drainEvents();
  for (const buildingId of specialistBuildingIds()) {
    if (!simulation.isContentUnlocked(buildingId)) {
      throw new Error(
        `F4 visual fixture is missing legal unlock ${buildingId}`
      );
    }
  }
  return simulation;
}

function freshUnlockedWorkshop(): Simulation {
  return Simulation.fromSave(
    unlockedBaseSave,
    SIMULATION_CONTENT
  );
}

function fixture(
  id: string,
  simulation: Simulation,
  authority: Readonly<Record<string, unknown>>
): SpecialistF4Fixture {
  const save = simulation.toSave();
  const serialized = simulation.serializeSave();
  const restored = Simulation.fromSave(save, SIMULATION_CONTENT);
  if (restored.serializeSave() !== serialized) {
    throw new Error(`F4 visual fixture ${id} is not canonical V7`);
  }
  return {
    id,
    serialized,
    sha256: createHash("sha256")
      .update(serialized)
      .digest("hex"),
    seed: save.seed,
    tick: save.tick,
    buildingCount: save.buildings.length,
    authority
  };
}

function specialistBuildingIds(): readonly BuildingDefinitionId[] {
  return [
    "building.extractor",
    "building.extractor.forestry",
    "building.extractor.surface-mine",
    "building.extractor.deep-mine"
  ];
}

function tickUntil(
  simulation: Simulation,
  predicate: () => boolean,
  maximumTicks = MAX_TRANSITION_TICKS
): void {
  if (predicate()) return;
  for (let index = 0; index < maximumTicks; index += 1) {
    simulation.tickSteps(1);
    if (predicate()) return;
  }
  throw new Error(
    `F4 visual fixture did not converge after ${maximumTicks} ticks`
  );
}

function stateAt(
  simulation: Simulation,
  position: GridPosition
): BuildingOperatingState {
  const snapshot = simulation.buildingSnapshot(position);
  if (!snapshot) {
    throw new Error(
      `F4 visual fixture building is missing at ${position.x},${position.y}`
    );
  }
  return snapshot.diagnostic.state;
}

function requiredExtractor(
  simulation: Simulation,
  position: GridPosition
) {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "extractor") {
    throw new Error(
      `F4 visual fixture extractor is missing at ${position.x},${position.y}`
    );
  }
  return building;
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

function remove(
  simulation: Simulation,
  position: GridPosition
): void {
  if (!simulation.removeBuilding(position)) {
    throw new Error(
      `Cannot remove fixture building at ${position.x},${position.y}`
    );
  }
}

function directionName(direction: Direction): string {
  if (direction === 0) return "north";
  if (direction === 1) return "east";
  if (direction === 2) return "south";
  return "west";
}

function outputTarget(
  anchor: GridPosition,
  direction: Direction
): GridPosition {
  if (direction === 0) return { x: anchor.x, y: anchor.y - 1 };
  if (direction === 1) return { x: anchor.x + 1, y: anchor.y };
  if (direction === 2) return { x: anchor.x, y: anchor.y + 1 };
  return { x: anchor.x - 1, y: anchor.y };
}

function horizontal(
  start: number,
  end: number,
  y: number
): GridPosition[] {
  const step = start <= end ? 1 : -1;
  return Array.from(
    { length: Math.abs(end - start) + 1 },
    (_, index) => ({ x: start + index * step, y })
  );
}

function vertical(
  start: number,
  end: number,
  x: number
): GridPosition[] {
  const step = start <= end ? 1 : -1;
  return Array.from(
    { length: Math.abs(end - start) + 1 },
    (_, index) => ({ x, y: start + index * step })
  );
}
