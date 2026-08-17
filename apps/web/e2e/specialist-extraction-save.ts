import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition
} from "@fluxloom/sim";

export const FORESTRY_ANCHOR = { x: -6, y: 0 } as const;
export const SURFACE_MINE_ANCHOR = { x: 5, y: 0 } as const;

export type SpecialistFixtureKind =
  | "unlocked-empty"
  | "forestry-queue-full";

const RESEARCH_LINES = [
  {
    objectiveId: "objective.research.wood",
    source: FORESTRY_ANCHOR,
    direction: 1,
    belts: horizontal(-5, -1, 0)
  },
  {
    objectiveId: "objective.research.iron",
    source: { x: 6, y: 0 },
    direction: 3,
    belts: horizontal(5, 1, 0)
  },
  {
    objectiveId: "objective.research.copper",
    source: { x: 0, y: -9 },
    direction: 2,
    belts: vertical(-8, -1, 0)
  },
  {
    objectiveId: "objective.research.coal",
    source: { x: 0, y: 9 },
    direction: 0,
    belts: vertical(8, 1, 0)
  },
  {
    objectiveId: "objective.research.gold",
    source: { x: 13, y: 0 },
    direction: 3,
    belts: horizontal(12, 1, 0)
  }
] as const;

export function createSpecialistFixture(
  kind: SpecialistFixtureKind
): string {
  const simulation = createUnlockedWorkshop();
  if (kind === "forestry-queue-full") {
    place(
      simulation,
      "building.extractor.forestry",
      FORESTRY_ANCHOR,
      1
    );
    simulation.tickSteps(60);
    const forestry = requiredExtractor(
      simulation,
      FORESTRY_ANCHOR
    );
    if (
      forestry.outputQueue.length !== 3 ||
      forestry.sourceStates[0]?.cycleTicks !== 0
    ) {
      throw new Error("Forestry queue fixture did not reach full");
    }
  }
  const serialized = simulation.serializeSave();
  const restored = Simulation.fromSave(
    simulation.toSave(),
    SIMULATION_CONTENT
  );
  if (restored.serializeSave() !== serialized) {
    throw new Error("Specialist fixture is not canonical V7");
  }
  return serialized;
}

function createUnlockedWorkshop(): Simulation {
  const simulation = new Simulation(9988, SIMULATION_CONTENT);
  for (const line of RESEARCH_LINES) {
    place(
      simulation,
      "building.extractor",
      line.source,
      line.direction
    );
    for (const belt of line.belts) {
      place(simulation, "building.belt", belt, line.direction);
    }
    for (
      let ticks = 0;
      ticks < 10_000 &&
      !simulation
        .snapshot()
        .progression.completedObjectiveIds.includes(
          line.objectiveId
        );
      ticks += 1
    ) {
      simulation.tickSteps(1);
    }
    if (
      !simulation
        .snapshot()
        .progression.completedObjectiveIds.includes(
          line.objectiveId
        )
    ) {
      throw new Error(`Research line stalled: ${line.objectiveId}`);
    }
    remove(simulation, line.source);
    for (const belt of line.belts) remove(simulation, belt);
  }
  simulation.drainEvents();
  for (const buildingId of [
    "building.extractor",
    "building.extractor.forestry",
    "building.extractor.surface-mine"
  ]) {
    if (!simulation.isContentUnlocked(buildingId)) {
      throw new Error(`Missing legal unlock ${buildingId}`);
    }
  }
  return simulation;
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
      `Fixture placement failed ${buildingId} at ` +
        `${position.x},${position.y}: ${result.reason}`
    );
  }
}

function remove(
  simulation: Simulation,
  position: GridPosition
): void {
  if (!simulation.removeBuilding(position)) {
    throw new Error(
      `Fixture removal failed at ${position.x},${position.y}`
    );
  }
}

function requiredExtractor(
  simulation: Simulation,
  position: GridPosition
) {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "extractor") {
    throw new Error("Expected extractor fixture building");
  }
  return building;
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
