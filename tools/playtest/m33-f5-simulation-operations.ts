import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition,
  type ObjectiveId,
  type SaveGame
} from "@fluxloom/sim";
import { M33_F5_FIXTURE_SEED } from "./m33-f5-fixture-model";

type ResearchStage = "wood" | "iron" | "copper" | "coal";

interface ResearchLine {
  readonly stage: ResearchStage;
  readonly objectiveId: ObjectiveId;
  readonly source: GridPosition;
  readonly direction: Direction;
  readonly belts: readonly GridPosition[];
}

const RESEARCH_LINES: readonly ResearchLine[] = [
  {
    stage: "wood",
    objectiveId: "objective.research.wood",
    source: { x: -6, y: 0 },
    direction: 1,
    belts: horizontal(-5, -2, 0)
  },
  {
    stage: "iron",
    objectiveId: "objective.research.iron",
    source: { x: 6, y: 0 },
    direction: 3,
    belts: horizontal(5, 2, 0)
  },
  {
    stage: "copper",
    objectiveId: "objective.research.copper",
    source: { x: 0, y: -9 },
    direction: 2,
    belts: vertical(-8, -2, 0)
  },
  {
    stage: "coal",
    objectiveId: "objective.research.coal",
    source: { x: 0, y: 9 },
    direction: 0,
    belts: vertical(8, 2, 0)
  }
];

const checkpointSaves = new Map<ResearchStage, SaveGame>();

export function createFreshWorkshop(): Simulation {
  return new Simulation(
    M33_F5_FIXTURE_SEED,
    SIMULATION_CONTENT
  );
}

export function createWorkshopAfter(
  stage: ResearchStage
): Simulation {
  const cached = checkpointSaves.get(stage);
  if (cached) {
    return Simulation.fromSave(cached, SIMULATION_CONTENT);
  }

  const simulation = createFreshWorkshop();
  if (
    !simulation.recordTutorialAction({
      type: "building.selected",
      buildingId: "building.extractor"
    })
  ) {
    throw new Error(
      "M3.3 F5 progression fixture could not record the real tutorial selection"
    );
  }
  for (const line of RESEARCH_LINES) {
    completeResearchLine(simulation, line);
    checkpointSaves.set(line.stage, simulation.toSave());
    if (line.stage === stage) break;
  }
  const save = checkpointSaves.get(stage);
  if (!save) {
    throw new Error(`Failed to create research checkpoint ${stage}`);
  }
  return Simulation.fromSave(save, SIMULATION_CONTENT);
}

export function placeRequired(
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

export function removeRequired(
  simulation: Simulation,
  position: GridPosition
): void {
  if (!simulation.removeBuilding(position)) {
    throw new Error(
      `Cannot remove building at ${position.x},${position.y}`
    );
  }
}

export function tickUntil(
  simulation: Simulation,
  predicate: () => boolean,
  maximumTicks = 20_000
): number {
  if (predicate()) return 0;
  for (let elapsed = 1; elapsed <= maximumTicks; elapsed += 1) {
    simulation.tickSteps(1);
    if (predicate()) return elapsed;
  }
  throw new Error(
    `M3.3 F5 fixture did not converge after ${maximumTicks} ticks`
  );
}

export function horizontal(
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

export function vertical(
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

function completeResearchLine(
  simulation: Simulation,
  line: ResearchLine
): void {
  placeRequired(
    simulation,
    "building.extractor",
    line.source,
    line.direction
  );
  for (const belt of line.belts) {
    placeRequired(
      simulation,
      "building.belt",
      belt,
      line.direction
    );
  }
  tickUntil(simulation, () =>
    simulation
      .snapshot()
      .progression.completedObjectiveIds.includes(
        line.objectiveId
      )
  );
  removeRequired(simulation, line.source);
  for (const belt of line.belts) {
    removeRequired(simulation, belt);
  }
  simulation.drainEvents();
}
